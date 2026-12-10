// Sample data for the site and the browser demo. Made up, but shaped like the real product's:
// leaf rows per campaign per day, every ratio worked out from sums. Seeded per campaign and day,
// so a day's figures stay the same whatever window is asked for.

export type Platform = "meta" | "google";
export type Goal = "leads" | "awareness";

export interface Campaign {
  id: string;
  name: string;
  platform: Platform;
  market: string;
  funnel: "Prospecting" | "Retargeting";
  goal: Goal;
  dailySpend: number;
  cpl: number;
  qualifiedRate: number;
  ctr: number;
  cpm: number;
  /** Growth of the cost per lead over 90 days: 0.2 = 20% dearer by the end. */
  drift: number;
}

export interface DayRow {
  date: string;
  campaignId: string;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  qualified: number;
}

export interface Totals {
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  qualified: number;
  cpl: number | null;
  cpql: number | null;
  ctr: number | null;
  cpm: number | null;
}

export const TARGET_CPL = 20;
export const MONTHLY_BUDGET = 52_000;

export const PLATFORM_NAME: Record<Platform, string> = { meta: "Meta Ads", google: "Google Ads" };

export const CAMPAIGNS: Campaign[] = [
  c(
    "m1",
    "UK | Prospecting | Lead form | Spring offer",
    "meta",
    "United Kingdom",
    "Prospecting",
    "leads",
    310,
    14.2,
    0.34,
    0.011,
    9.5,
    -0.08,
  ),
  c(
    "m2",
    "UAE | Prospecting | Lead form | Launch",
    "meta",
    "United Arab Emirates",
    "Prospecting",
    "leads",
    240,
    18.9,
    0.29,
    0.009,
    8.1,
    0.05,
  ),
  c(
    "m3",
    "UK | Retargeting | Carousel | Site visitors",
    "meta",
    "United Kingdom",
    "Retargeting",
    "leads",
    120,
    11.4,
    0.41,
    0.016,
    14.3,
    0,
  ),
  c(
    "m4",
    "KSA | Prospecting | Lead form | Broad",
    "meta",
    "Saudi Arabia",
    "Prospecting",
    "leads",
    180,
    31.5,
    0.18,
    0.008,
    7.2,
    0.25,
  ),
  c(
    "m5",
    "US | Prospecting | Video | Brand story",
    "meta",
    "United States",
    "Prospecting",
    "awareness",
    150,
    0,
    0,
    0.004,
    5.8,
    0,
  ),
  c(
    "g1",
    "UK | Search | Brand",
    "google",
    "United Kingdom",
    "Retargeting",
    "leads",
    95,
    9.8,
    0.47,
    0.082,
    48,
    0,
  ),
  c(
    "g2",
    "UK | Search | Generic",
    "google",
    "United Kingdom",
    "Prospecting",
    "leads",
    260,
    24.6,
    0.31,
    0.046,
    36,
    0.12,
  ),
  c(
    "g3",
    "UAE | Search | Generic",
    "google",
    "United Arab Emirates",
    "Prospecting",
    "leads",
    170,
    21.3,
    0.27,
    0.039,
    31,
    0.02,
  ),
  c(
    "g4",
    "US | Performance Max | Leads",
    "google",
    "United States",
    "Prospecting",
    "leads",
    220,
    17.6,
    0.22,
    0.012,
    11,
    -0.05,
  ),
  c(
    "g5",
    "UK | Display | Remarketing",
    "google",
    "United Kingdom",
    "Retargeting",
    "leads",
    85,
    58,
    0.15,
    0.003,
    3.4,
    0.1,
  ),
];

function c(
  id: string,
  name: string,
  platform: Platform,
  market: string,
  funnel: Campaign["funnel"],
  goal: Goal,
  dailySpend: number,
  cpl: number,
  qualifiedRate: number,
  ctr: number,
  cpm: number,
  drift: number,
): Campaign {
  return {
    id,
    name,
    platform,
    market,
    funnel,
    goal,
    dailySpend,
    cpl,
    qualifiedRate,
    ctr,
    cpm,
    drift,
  };
}

/** Deterministic 0..1 from a string (FNV-1a, then mulberry32). */
export function seeded(key: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  let s = h >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDay(d);
}

/** The `days` full days ending yesterday (data runs to yesterday, as on the platforms). */
export function lastDays(today: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) => addDays(today, i - days));
}

const EPOCH = Date.UTC(2026, 0, 1);

export function dayRow(campaign: Campaign, date: string): DayRow {
  const r = seeded(`${campaign.id}:${date}`);
  const d = new Date(`${date}T00:00:00Z`);
  const weekday = [0.82, 1.04, 1.08, 1.06, 1.02, 0.96, 0.84][d.getUTCDay()]!;
  const age = (d.getTime() - EPOCH) / 86_400_000;
  const season = 1 + 0.08 * Math.sin((age / 365) * Math.PI * 2);
  const spend = round2(campaign.dailySpend * weekday * season * (0.86 + 0.28 * r()));
  const impressions = Math.round((spend / campaign.cpm) * 1000 * (0.9 + 0.2 * r()));
  const clicks = Math.round(impressions * campaign.ctr * (0.85 + 0.3 * r()));
  let leads = 0;
  let qualified = 0;
  if (campaign.goal === "leads") {
    const drift = 1 + campaign.drift * Math.min(1, Math.max(0, (age % 120) / 90));
    leads = Math.max(0, Math.round((spend / (campaign.cpl * drift)) * (0.7 + 0.6 * r())));
    qualified = Math.round(leads * campaign.qualifiedRate * (0.7 + 0.6 * r()));
  }
  return { date, campaignId: campaign.id, spend, impressions, clicks, leads, qualified };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export interface Filter {
  platform: Platform | "all";
  campaignIds?: string[];
}

export function campaignsFor(filter: Filter): Campaign[] {
  return CAMPAIGNS.filter(
    (k) =>
      (filter.platform === "all" || k.platform === filter.platform) &&
      (!filter.campaignIds || filter.campaignIds.includes(k.id)),
  );
}

export function rows(dates: string[], filter: Filter): DayRow[] {
  return campaignsFor(filter).flatMap((k) => dates.map((date) => dayRow(k, date)));
}

/** Sums first, ratios from the sums; a ratio with nothing under it is null, never zero. */
export function totals(list: DayRow[]): Totals {
  const t = { spend: 0, impressions: 0, clicks: 0, leads: 0, qualified: 0 };
  for (const r of list) {
    t.spend += r.spend;
    t.impressions += r.impressions;
    t.clicks += r.clicks;
    t.leads += r.leads;
    t.qualified += r.qualified;
  }
  return {
    ...t,
    spend: round2(t.spend),
    cpl: t.leads > 0 ? t.spend / t.leads : null,
    cpql: t.qualified > 0 ? t.spend / t.qualified : null,
    ctr: t.impressions > 0 ? t.clicks / t.impressions : null,
    cpm: t.impressions > 0 ? (t.spend / t.impressions) * 1000 : null,
  };
}

export function byDay(dates: string[], list: DayRow[]): { date: string; totals: Totals }[] {
  return dates.map((date) => ({ date, totals: totals(list.filter((r) => r.date === date)) }));
}

export function byCampaign(
  list: DayRow[],
  filter: Filter,
): { campaign: Campaign; totals: Totals }[] {
  return campaignsFor(filter).map((campaign) => ({
    campaign,
    totals: totals(list.filter((r) => r.campaignId === campaign.id)),
  }));
}

/** Month-to-date spend and a straight-line month-end forecast. */
export function pacing(today: string) {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const elapsed = d - 1;
  const first = `${today.slice(0, 8)}01`;
  const dates = Array.from({ length: elapsed }, (_, i) => addDays(first, i));
  const spent = totals(rows(dates, { platform: "all" })).spend;
  const forecast = elapsed > 0 ? (spent / elapsed) * daysInMonth : 0;
  return { budget: MONTHLY_BUDGET, spent, forecast, elapsed, daysInMonth };
}

// ---- Recommendations (rules over the last 14 days, as the product's playbook does) ----

export type Action = "Scale" | "Cut" | "Test" | "Fix";
export type Severity = "high" | "medium" | "low";

export interface Recommendation {
  id: string;
  rule: string;
  action: Action;
  severity: Severity;
  campaign: Campaign;
  title: string;
  evidence: string;
  plan: string;
  source: string;
}

export function recommendations(today: string): Recommendation[] {
  const dates = lastDays(today, 14);
  const list = byCampaign(rows(dates, { platform: "all" }), { platform: "all" });
  const out: Recommendation[] = [];
  for (const { campaign, totals: t } of list) {
    if (campaign.goal !== "leads" || t.cpl === null) continue;
    const cpl = `$${t.cpl.toFixed(2)}`;
    if (t.cpl > TARGET_CPL * 2) {
      out.push({
        id: `l1-${campaign.id}`,
        rule: "L1",
        action: "Cut",
        severity: "high",
        campaign,
        title: "Cost per lead is more than twice the target",
        evidence: `${cpl} per lead over the last 14 days against a $${TARGET_CPL} target, from ${t.leads} leads.`,
        plan: "Pause the weakest ad sets or move this budget to campaigns under target.",
        source: "Playbook L1 · platform guidance on cost-per-result bidding",
      });
    } else if (t.cpl > TARGET_CPL * 1.3) {
      out.push({
        id: `l2-${campaign.id}`,
        rule: "L2",
        action: "Fix",
        severity: "medium",
        campaign,
        title: "Cost per lead is drifting above target",
        evidence: `${cpl} per lead over 14 days, ${Math.round((t.cpl / TARGET_CPL - 1) * 100)}% above the $${TARGET_CPL} target.`,
        plan: "Check audience overlap and creative fatigue before cutting budget.",
        source: "Playbook L2 · platform guidance on audience overlap",
      });
    } else if (t.cpl < TARGET_CPL * 0.75 && t.leads >= 40) {
      out.push({
        id: `w1-${campaign.id}`,
        rule: "W1",
        action: "Scale",
        severity: "low",
        campaign,
        title: "Room to scale: well under target with steady volume",
        evidence: `${cpl} per lead from ${t.leads} leads in 14 days, ${Math.round((1 - t.cpl / TARGET_CPL) * 100)}% under target.`,
        plan: "Raise the daily budget by up to 20% and review again in 7 days.",
        source: "Playbook W1 · platform guidance on budget changes and the learning phase",
      });
    }
  }
  const fatigued = CREATIVES.find((k) => k.health === "Fatigued");
  if (fatigued) {
    const campaign = CAMPAIGNS.find((k) => k.id === fatigued.campaignId)!;
    out.push({
      id: `c2-${fatigued.id}`,
      rule: "C2",
      action: "Test",
      severity: "medium",
      campaign,
      title: "Creative fatigue: click-through falling as frequency rises",
      evidence: `"${fatigued.name}": frequency ${fatigued.frequency.toFixed(1)}, click-through down ${fatigued.ctrDrop}% in 14 days.`,
      plan: "Test two fresh variants against it; keep the winner after 7 days and 30 results.",
      source: "Playbook C2 · platform guidance on creative refresh",
    });
  }
  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ---- Creatives ----

export type Health = "Healthy" | "Watch" | "Fatigued" | "Learning";

export interface Creative {
  id: string;
  name: string;
  campaignId: string;
  format: "Video" | "Image" | "Carousel";
  spend: number;
  impressions: number;
  ctr: number;
  leads: number;
  frequency: number;
  ctrDrop: number;
  health: Health;
  hue: number;
}

export const CREATIVES: Creative[] = [
  cr(
    "k1",
    "Spring offer · 15s video",
    "m1",
    "Video",
    4820,
    512000,
    0.0124,
    371,
    2.1,
    0,
    "Healthy",
    252,
  ),
  cr(
    "k2",
    "Testimonial · square image",
    "m1",
    "Image",
    2210,
    268000,
    0.0098,
    142,
    2.6,
    4,
    "Watch",
    200,
  ),
  cr(
    "k3",
    "Launch · carousel of 5",
    "m2",
    "Carousel",
    3940,
    488000,
    0.0091,
    196,
    2.4,
    2,
    "Healthy",
    168,
  ),
  cr(
    "k4",
    "Site visitors · offer reminder",
    "m3",
    "Image",
    1630,
    114000,
    0.0071,
    64,
    6.8,
    38,
    "Fatigued",
    14,
  ),
  cr(
    "k5",
    "Broad · product demo 30s",
    "m4",
    "Video",
    2870,
    401000,
    0.0083,
    88,
    1.9,
    0,
    "Watch",
    32,
  ),
  cr(
    "k6",
    "Brand story · 60s video",
    "m5",
    "Video",
    2440,
    420000,
    0.0042,
    0,
    1.6,
    0,
    "Healthy",
    300,
  ),
  cr(
    "k7",
    "Performance Max · asset group A",
    "g4",
    "Image",
    3310,
    302000,
    0.0119,
    187,
    1.4,
    0,
    "Healthy",
    45,
  ),
  cr(
    "k8",
    "Remarketing · banner set",
    "g5",
    "Image",
    1180,
    351000,
    0.0029,
    21,
    5.2,
    12,
    "Watch",
    120,
  ),
  cr(
    "k9",
    "New angle · founder video",
    "m2",
    "Video",
    410,
    41000,
    0.0131,
    19,
    1.1,
    0,
    "Learning",
    330,
  ),
];

function cr(
  id: string,
  name: string,
  campaignId: string,
  format: Creative["format"],
  spend: number,
  impressions: number,
  ctr: number,
  leads: number,
  frequency: number,
  ctrDrop: number,
  health: Health,
  hue: number,
): Creative {
  return {
    id,
    name,
    campaignId,
    format,
    spend,
    impressions,
    ctr,
    leads,
    frequency,
    ctrDrop,
    health,
    hue,
  };
}

// ---- Audiences (cost per lead by age and gender) ----

export const AGES = ["18–24", "25–34", "35–44", "45–54", "55–64", "65+"] as const;
export const GENDERS = ["Women", "Men"] as const;

export interface Segment {
  age: (typeof AGES)[number];
  gender: (typeof GENDERS)[number];
  spend: number;
  leads: number;
}

export function audience(): Segment[] {
  const shape = [1.45, 0.82, 0.9, 1.08, 1.35, 2.1];
  return AGES.flatMap((age, i) =>
    GENDERS.map((gender, g) => {
      const r = seeded(`aud:${age}:${gender}`);
      const spend = Math.round(
        [1900, 6200, 5400, 3600, 2100, 900][i]! * (g ? 0.92 : 1.08) * (0.9 + 0.2 * r()),
      );
      const cpl = 17.5 * shape[i]! * (g ? 1.06 : 0.95) * (0.9 + 0.2 * r());
      return { age, gender, spend, leads: Math.round(spend / cpl) };
    }),
  );
}

// ---- Website (GA4 and the site audit) ----

export const CHANNELS = [
  { name: "Organic search", sessions: 48210, keyEvents: 1320 },
  { name: "Paid social", sessions: 31480, keyEvents: 1105 },
  { name: "Paid search", sessions: 22760, keyEvents: 1384 },
  { name: "Direct", sessions: 17930, keyEvents: 512 },
  { name: "Referral", sessions: 6120, keyEvents: 188 },
  { name: "Email", sessions: 4380, keyEvents: 266 },
];

export const AUDIT_AREAS = [
  { area: "Performance", score: 71, open: 6 },
  { area: "Search", score: 86, open: 4 },
  { area: "Security", score: 93, open: 2 },
  { area: "Tracking", score: 78, open: 3 },
  { area: "Content", score: 82, open: 5 },
];

export const FINDINGS = [
  {
    severity: "high" as Severity,
    area: "Tracking",
    title: "Lead form thank-you page sends no key event",
    detail: "2,140 paid sessions reached it in 30 days; none were counted as a conversion.",
  },
  {
    severity: "high" as Severity,
    area: "Performance",
    title: "Largest content paint over 4 s on mobile for the top landing page",
    detail: "The hero image is 1.8 MB. Serve it in a modern format at the shown size.",
  },
  {
    severity: "medium" as Severity,
    area: "Search",
    title: "Two landing pages answer 404 but still receive paid clicks",
    detail: "Ads still point at them: 612 clicks in 30 days.",
  },
  {
    severity: "medium" as Severity,
    area: "Content",
    title: "Duplicate page titles on 9 pages",
    detail: "Search results cannot tell these pages apart.",
  },
  {
    severity: "low" as Severity,
    area: "Security",
    title: "No Content-Security-Policy header on the blog",
    detail: "Other pages send one; the blog's server does not.",
  },
];

// ---- Experiments ----

export const EXPERIMENTS = [
  {
    name: "Instant form vs landing page",
    metric: "Cost per lead",
    status: "Decided" as const,
    control: { name: "Landing page", value: 21.4, results: 412 },
    variant: { name: "Instant form", value: 17.6, results: 498 },
    confidence: 0.97,
    verdict: "Instant form wins: 18% lower cost per lead.",
  },
  {
    name: "Broad vs interest targeting",
    metric: "Cost per qualified lead",
    status: "Running" as const,
    control: { name: "Interests", value: 61.2, results: 38 },
    variant: { name: "Broad", value: 57.9, results: 41 },
    confidence: 0.58,
    verdict: "Day 9 of 21: too early to call.",
  },
  {
    name: "Carousel vs single video",
    metric: "Click-through rate",
    status: "Decided" as const,
    control: { name: "Single video", value: 0.0112, results: 5210 },
    variant: { name: "Carousel", value: 0.0109, results: 4980 },
    confidence: 0.31,
    verdict: "No clear difference: keep the cheaper one to produce.",
  },
];
