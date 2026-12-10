import { describe, expect, it } from "vitest";
import { change, esc, money, percent, shortDate, signedPercent } from "../../src/shared/format.ts";

describe("format", () => {
  it("shows money in whole dollars from 1,000 and with cents below", () => {
    expect(money(12480.4)).toBe("$12,480");
    expect(money(18.424)).toBe("$18.42");
    expect(money(null)).toBe("–");
    expect(money(Number.NaN)).toBe("–");
  });

  it("shows ratios as percentages", () => {
    expect(percent(0.0234)).toBe("2.34%");
    expect(percent(null)).toBe("–");
  });

  it("has no change against an empty earlier period, never an infinite one", () => {
    expect(change(10, 0)).toBeNull();
    expect(signedPercent(null)).toBe("no earlier data");
    expect(change(110, 100)).toBeCloseTo(0.1);
  });

  it("calls a change that rounds to 0.0% no change, and uses a real minus sign", () => {
    expect(signedPercent(0.0004)).toBe("no change");
    expect(signedPercent(0.124)).toBe("+12.4%");
    expect(signedPercent(-0.03)).toBe("−3.0%");
  });

  it("formats dates in UTC whatever the browser's zone", () => {
    expect(shortDate("2026-12-01")).toBe("Dec 1");
  });

  it("escapes text for HTML", () => {
    expect(esc(`<img src=x onerror="a">&'`)).toBe(
      "&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;",
    );
  });
});
