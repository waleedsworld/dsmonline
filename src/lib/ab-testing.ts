/**
 * Lightweight, dependency-free A/B testing harness.
 *
 * Provides deterministic (sticky) variant assignment and a small event bus so
 * conversion signals can be forwarded to any analytics sink. Everything is
 * client-side and degrades gracefully when `window` / `localStorage` are
 * unavailable (SSR, private mode, tests without jsdom, etc.).
 */

const VISITOR_KEY = "dsm-ab-visitor";
const ASSIGNMENT_KEY = "dsm-ab-assignments";

/** A single arm of an experiment. */
export interface Variant {
  /** Stable identifier, e.g. `"control"` or `"variant-b"`. */
  id: string;
  /** Relative weight for traffic split. Defaults to 1 (even split). */
  weight?: number;
}

/** Declarative definition of an experiment. */
export interface ExperimentConfig {
  /** Stable, unique experiment key. */
  id: string;
  /** Two or more variants. The first is treated as the control fallback. */
  variants: Variant[];
}

/** A tracked interaction tied to an experiment + assigned variant. */
export interface ExperimentEvent {
  experimentId: string;
  variantId: string;
  /** Event name, e.g. `"exposure"` or `"cta_click"`. */
  event: string;
  /** Optional numeric payload (revenue, count, ...). */
  value?: number;
  metadata?: Record<string, unknown>;
  visitorId: string;
  timestamp: number;
}

export type EventSink = (event: ExperimentEvent) => void;

const isBrowser = (): boolean =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined";

function safeGet(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage full or blocked — assignment simply won't persist */
  }
}

/** FNV-1a 32-bit hash → stable unsigned integer for a string. */
export function hashString(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    // 32-bit FNV prime multiply via shifts to stay in integer range.
    hash = (hash + ((hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24))) >>> 0;
  }
  return hash >>> 0;
}

function randomId(): string {
  if (isBrowser() && typeof window.crypto?.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Returns a persistent, anonymous visitor id (created on first call). */
export function getVisitorId(): string {
  const existing = safeGet(VISITOR_KEY);
  if (existing) return existing;
  const id = randomId();
  safeSet(VISITOR_KEY, id);
  return id;
}

function readAssignments(): Record<string, string> {
  const raw = safeGet(ASSIGNMENT_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAssignment(experimentId: string, variantId: string): void {
  const all = readAssignments();
  all[experimentId] = variantId;
  safeSet(ASSIGNMENT_KEY, JSON.stringify(all));
}

/**
 * Deterministically assigns the visitor to a variant.
 *
 * Assignment is sticky: once bucketed, the visitor keeps that variant (as long
 * as it still exists in the config) even if weights later change. When no
 * visitor id is supplied the persistent one is used so results are stable
 * across reloads.
 */
export function assignVariant(config: ExperimentConfig, visitorId?: string): string {
  const variants = config.variants.filter((v) => (v.weight ?? 1) > 0);
  if (variants.length === 0) {
    throw new Error(`Experiment "${config.id}" has no variants with positive weight.`);
  }

  const vid = visitorId ?? getVisitorId();

  // Honour an existing sticky assignment if the variant is still valid.
  const stored = readAssignments()[config.id];
  if (stored && variants.some((v) => v.id === stored)) {
    return stored;
  }

  const totalWeight = variants.reduce((sum, v) => sum + (v.weight ?? 1), 0);
  // Map the hash into [0, totalWeight) with good granularity.
  const bucket = (hashString(`${config.id}:${vid}`) % 10000) / 10000 * totalWeight;

  let cumulative = 0;
  let chosen = variants[0].id;
  for (const variant of variants) {
    cumulative += variant.weight ?? 1;
    if (bucket < cumulative) {
      chosen = variant.id;
      break;
    }
  }

  writeAssignment(config.id, chosen);
  return chosen;
}

const sinks = new Set<EventSink>();

/**
 * Registers an analytics sink. Returns an unsubscribe function.
 * Wire this to your analytics provider once at app startup.
 */
export function registerSink(sink: EventSink): () => void {
  sinks.add(sink);
  return () => {
    sinks.delete(sink);
  };
}

/** For tests / teardown — removes every registered sink. */
export function clearSinks(): void {
  sinks.clear();
}

/** Emits an experiment event to every registered sink + a DOM CustomEvent. */
export function trackEvent(params: {
  experimentId: string;
  variantId: string;
  event: string;
  value?: number;
  metadata?: Record<string, unknown>;
  visitorId?: string;
}): ExperimentEvent {
  const payload: ExperimentEvent = {
    experimentId: params.experimentId,
    variantId: params.variantId,
    event: params.event,
    value: params.value,
    metadata: params.metadata,
    visitorId: params.visitorId ?? getVisitorId(),
    timestamp: Date.now(),
  };

  for (const sink of sinks) {
    try {
      sink(payload);
    } catch {
      /* a broken sink must never break the app */
    }
  }

  if (isBrowser()) {
    window.dispatchEvent(new CustomEvent<ExperimentEvent>("ab:event", { detail: payload }));
  }

  return payload;
}
