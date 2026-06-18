import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  assignVariant,
  clearSinks,
  getVisitorId,
  hashString,
  registerSink,
  trackEvent,
  type ExperimentConfig,
} from "./ab-testing";

const twoWay: ExperimentConfig = {
  id: "exp-two-way",
  variants: [{ id: "control" }, { id: "variant-b" }],
};

beforeEach(() => {
  localStorage.clear();
  clearSinks();
});

describe("hashString", () => {
  it("is deterministic and unsigned", () => {
    const a = hashString("hello");
    expect(hashString("hello")).toBe(a);
    expect(a).toBeGreaterThanOrEqual(0);
  });

  it("produces different hashes for different inputs", () => {
    expect(hashString("a")).not.toBe(hashString("b"));
  });
});

describe("getVisitorId", () => {
  it("creates and persists a stable id", () => {
    const id = getVisitorId();
    expect(id).toBeTruthy();
    expect(getVisitorId()).toBe(id);
  });
});

describe("assignVariant", () => {
  it("returns a valid variant id", () => {
    const v = assignVariant(twoWay, "visitor-1");
    expect(["control", "variant-b"]).toContain(v);
  });

  it("is deterministic for the same visitor", () => {
    const first = assignVariant(twoWay, "visitor-42");
    localStorage.clear(); // drop sticky cache to prove hashing is stable
    const second = assignVariant(twoWay, "visitor-42");
    expect(second).toBe(first);
  });

  it("stays sticky via storage even if weights later change", () => {
    const first = assignVariant(twoWay, "visitor-7");
    const reweighted: ExperimentConfig = {
      id: twoWay.id,
      variants: [
        { id: "control", weight: 1 },
        { id: "variant-b", weight: 999 },
      ],
    };
    expect(assignVariant(reweighted, "visitor-7")).toBe(first);
  });

  it("respects weights across many visitors (~50/50)", () => {
    const counts: Record<string, number> = { control: 0, "variant-b": 0 };
    for (let i = 0; i < 2000; i++) {
      localStorage.clear();
      counts[assignVariant(twoWay, `user-${i}`)]++;
    }
    // Expect a rough even split; allow generous tolerance.
    expect(counts.control).toBeGreaterThan(700);
    expect(counts["variant-b"]).toBeGreaterThan(700);
  });

  it("never assigns a zero-weight variant", () => {
    const config: ExperimentConfig = {
      id: "exp-zero",
      variants: [
        { id: "off", weight: 0 },
        { id: "on", weight: 1 },
      ],
    };
    for (let i = 0; i < 200; i++) {
      localStorage.clear();
      expect(assignVariant(config, `u-${i}`)).toBe("on");
    }
  });

  it("throws when no variant has positive weight", () => {
    expect(() =>
      assignVariant({ id: "empty", variants: [{ id: "x", weight: 0 }] }),
    ).toThrow();
  });
});

describe("trackEvent", () => {
  it("delivers events to registered sinks", () => {
    const sink = vi.fn();
    registerSink(sink);
    trackEvent({ experimentId: "exp", variantId: "control", event: "click", value: 3 });
    expect(sink).toHaveBeenCalledTimes(1);
    const payload = sink.mock.calls[0][0];
    expect(payload).toMatchObject({
      experimentId: "exp",
      variantId: "control",
      event: "click",
      value: 3,
    });
    expect(typeof payload.timestamp).toBe("number");
    expect(payload.visitorId).toBeTruthy();
  });

  it("unsubscribes cleanly and isolates throwing sinks", () => {
    const good = vi.fn();
    const bad = vi.fn(() => {
      throw new Error("boom");
    });
    registerSink(bad);
    const off = registerSink(good);
    expect(() =>
      trackEvent({ experimentId: "e", variantId: "v", event: "x" }),
    ).not.toThrow();
    expect(good).toHaveBeenCalledTimes(1);

    off();
    trackEvent({ experimentId: "e", variantId: "v", event: "y" });
    expect(good).toHaveBeenCalledTimes(1);
  });

  it("dispatches a DOM CustomEvent", () => {
    const listener = vi.fn();
    window.addEventListener("ab:event", listener);
    trackEvent({ experimentId: "e", variantId: "v", event: "z" });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("ab:event", listener);
  });
});
