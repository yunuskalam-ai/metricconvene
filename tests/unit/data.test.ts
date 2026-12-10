import { describe, expect, it } from "vitest";
import {
  byCampaign,
  CAMPAIGNS,
  dayRow,
  lastDays,
  pacing,
  recommendations,
  rows,
  TARGET_CPL,
  totals,
  type DayRow,
} from "../../src/shared/data.ts";

const TODAY = "2026-12-10";

describe("sample data", () => {
  it("gives the same figures for a day whatever window asks for it", () => {
    const k = CAMPAIGNS[0]!;
    expect(dayRow(k, "2026-11-20")).toEqual(dayRow(k, "2026-11-20"));
    const week = rows(lastDays(TODAY, 7), { platform: "all" });
    const month = rows(lastDays(TODAY, 30), { platform: "all" });
    const day = (list: DayRow[]) => list.filter((r) => r.date === "2026-12-09");
    expect(day(week)).toEqual(day(month));
  });

  it("ends the window yesterday", () => {
    const d = lastDays(TODAY, 7);
    expect(d).toHaveLength(7);
    expect(d.at(-1)).toBe("2026-12-09");
    expect(d[0]).toBe("2026-12-03");
  });

  it("works out ratios from sums, not as an average of daily ratios", () => {
    const list: DayRow[] = [
      {
        date: "a",
        campaignId: "x",
        spend: 100,
        impressions: 1000,
        clicks: 10,
        leads: 1,
        qualified: 0,
      },
      {
        date: "b",
        campaignId: "x",
        spend: 300,
        impressions: 3000,
        clicks: 30,
        leads: 9,
        qualified: 2,
      },
    ];
    const t = totals(list);
    expect(t.cpl).toBe(40); // 400 / 10, not the mean of 100 and 33.3
    expect(t.cpql).toBe(200);
    expect(t.ctr).toBeCloseTo(0.01);
  });

  it("leaves a ratio empty, never zero, when nothing is under it", () => {
    const t = totals([
      { date: "a", campaignId: "x", spend: 50, impressions: 0, clicks: 0, leads: 0, qualified: 0 },
    ]);
    expect(t.cpl).toBeNull();
    expect(t.cpql).toBeNull();
    expect(t.ctr).toBeNull();
    expect(t.cpm).toBeNull();
  });

  it("gives awareness campaigns no leads", () => {
    const awareness = CAMPAIGNS.filter((k) => k.goal === "awareness");
    expect(awareness.length).toBeGreaterThan(0);
    for (const k of awareness) expect(dayRow(k, "2026-12-01").leads).toBe(0);
  });

  it("filters by platform", () => {
    const meta = byCampaign(rows(lastDays(TODAY, 7), { platform: "meta" }), { platform: "meta" });
    expect(meta.every((c) => c.campaign.platform === "meta")).toBe(true);
  });

  it("forecasts the month in a straight line from the days so far", () => {
    const p = pacing(TODAY);
    expect(p.elapsed).toBe(9);
    expect(p.daysInMonth).toBe(31);
    expect(p.forecast).toBeCloseTo((p.spent / 9) * 31);
    expect(pacing("2026-12-01").forecast).toBe(0);
  });
});

describe("recommendations", () => {
  const recs = recommendations(TODAY);

  it("cuts only campaigns over twice the target and scales only well under it", () => {
    const t = byCampaign(rows(lastDays(TODAY, 14), { platform: "all" }), { platform: "all" });
    for (const r of recs) {
      const cpl = t.find((x) => x.campaign.id === r.campaign.id)!.totals.cpl!;
      if (r.rule === "L1") expect(cpl).toBeGreaterThan(TARGET_CPL * 2);
      if (r.rule === "W1") expect(cpl).toBeLessThan(TARGET_CPL * 0.75);
    }
    expect(recs.some((r) => r.action === "Cut")).toBe(true);
    expect(recs.some((r) => r.action === "Scale")).toBe(true);
  });

  it("never recommends on an awareness campaign's cost per lead", () => {
    expect(recs.filter((r) => r.rule !== "C2").every((r) => r.campaign.goal === "leads")).toBe(
      true,
    );
  });

  it("puts the most severe first and cites a source on every one", () => {
    const rank = { high: 0, medium: 1, low: 2 };
    const order = recs.map((r) => rank[r.severity]);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(recs.every((r) => r.source.startsWith("Playbook "))).toBe(true);
  });
});
