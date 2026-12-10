const locale = "en-US";

const money0 = new Intl.NumberFormat(locale, {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const money2 = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
const count = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });

/** Whole dollars from 1,000 up, cents below: "$12,480", "$18.42". */
export function money(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "–";
  return Math.abs(value) >= 1000 ? money0.format(value) : money2.format(value);
}

export function number(value: number | null): string {
  return value === null || !Number.isFinite(value) ? "–" : count.format(value);
}

export function short(value: number): string {
  return compact.format(value);
}

/** A ratio as a percent: 0.0234 -> "2.34%". */
export function percent(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return "–";
  return `${(value * 100).toFixed(digits)}%`;
}

/** Change between two periods; null when the earlier one is zero or missing (never "infinite"). */
export function change(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

/** "+12.4%", "−3.0%", "no change" (a change that rounds to 0.0%). */
export function signedPercent(value: number | null): string {
  if (value === null) return "no earlier data";
  const rounded = Math.round(value * 1000) / 10;
  if (rounded === 0) return "no change";
  return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(1)}%`;
}

const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });

export function shortDate(iso: string): string {
  return day.format(new Date(`${iso}T00:00:00Z`));
}

/** Escapes text for HTML built from template strings. */
export function esc(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
