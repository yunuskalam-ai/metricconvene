import { describe, expect, it } from "vitest";
import { canSee } from "../../src/demo/roles.ts";
import { bestShare, leadsAt, MARKETS, split } from "../../src/shared/simulator.ts";

describe("budget simulator", () => {
  it("has diminishing returns: the second $10k buys fewer leads than the first", () => {
    const m = MARKETS[0];
    const first = leadsAt(m, 10_000);
    const second = leadsAt(m, 20_000) - first;
    expect(second).toBeLessThan(first);
    expect(leadsAt(m, 0)).toBe(0);
  });

  it("spends the whole budget across both markets", () => {
    const s = split(40_000, 0.3);
    expect(s.a + s.b).toBeCloseTo(40_000);
    expect(s.a).toBeCloseTo(12_000);
  });

  it("finds the split with the most leads", () => {
    const best = split(40_000, bestShare(40_000)).leads;
    for (let p = 0; p <= 100; p += 5)
      expect(split(40_000, p / 100).leads).toBeLessThanOrEqual(best + 1e-9);
  });

  it("clamps a share outside 0..1", () => {
    expect(split(1000, 2).b).toBe(0);
    expect(split(1000, -1).a).toBe(0);
  });
});

describe("demo roles", () => {
  it("shows Settings to owners only", () => {
    expect(canSee("owner", "settings")).toBe(true);
    expect(canSee("analyst", "settings")).toBe(false);
    expect(canSee("viewer", "settings")).toBe(false);
    expect(canSee("viewer", "overview")).toBe(true);
  });
});
