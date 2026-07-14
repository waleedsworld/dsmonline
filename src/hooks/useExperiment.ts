import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  assignVariant,
  trackEvent,
  type ExperimentConfig,
} from "@/lib/ab-testing";

export interface UseExperimentResult {
  /** The variant id assigned to this visitor. */
  variant: string;
  /** Convenience predicate: `isVariant("control")`. */
  isVariant: (id: string) => boolean;
  /** Track a conversion / interaction for this experiment + variant. */
  track: (
    event: string,
    opts?: { value?: number; metadata?: Record<string, unknown> },
  ) => void;
}

/**
 * React hook for consuming an A/B experiment.
 *
 * Assigns a sticky variant on first render and, by default, fires a single
 * `"exposure"` event so impression counts line up with conversion counts.
 *
 * @example
 * const { variant, isVariant, track } = useExperiment({
 *   id: "hero-cta-copy",
 *   variants: [{ id: "control" }, { id: "consult" }],
 * });
 */
export function useExperiment(
  config: ExperimentConfig,
  options: { trackExposure?: boolean } = {},
): UseExperimentResult {
  const { trackExposure = true } = options;

  // Assignment is deterministic per (experiment id, visitor); recompute only
  // when the experiment identity changes.
  const variant = useMemo(
    () => assignVariant(config),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [config.id],
  );

  const track = useCallback(
    (event: string, opts?: { value?: number; metadata?: Record<string, unknown> }) => {
      trackEvent({
        experimentId: config.id,
        variantId: variant,
        event,
        value: opts?.value,
        metadata: opts?.metadata,
      });
    },
    [config.id, variant],
  );

  const exposedRef = useRef(false);
  useEffect(() => {
    if (!trackExposure || exposedRef.current) return;
    exposedRef.current = true;
    track("exposure");
  }, [trackExposure, track]);

  const isVariant = useCallback((id: string) => id === variant, [variant]);

  return { variant, isVariant, track };
}
