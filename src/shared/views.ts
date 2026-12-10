// HTML pieces shared by the landing page's product tour and the demo's pages.

import {
  AGES,
  AUDIT_AREAS,
  CAMPAIGNS,
  CREATIVES,
  EXPERIMENTS,
  GENDERS,
  PLATFORM_NAME,
  TARGET_CPL,
  type Creative,
  type Health,
  type Platform,
  type Recommendation,
  type Segment,
} from "./data.ts";
import { esc, money, number, percent } from "./format.ts";

export function platformChip(p: Platform): string {
  return `<span class="chip chip-${p}">${PLATFORM_NAME[p]}</span>`;
}

const ACTION_CHIP: Record<Recommendation["action"], string> = {
  Scale: "chip-good",
  Cut: "chip-bad",
  Test: "chip-accent",
  Fix: "chip-warn",
};

export function recItem(r: Recommendation, extra = ""): string {
  return `<article class="rec" data-rec="${esc(r.id)}">
    <div class="rec-head">
      <span class="chip ${ACTION_CHIP[r.action]}">${r.action}</span>
      <span class="chip plain">${r.severity === "high" ? "High" : r.severity === "medium" ? "Medium" : "Low"} priority</span>
      ${platformChip(r.campaign.platform)}
    </div>
    <strong>${esc(r.title)}</strong>
    <p>${esc(r.campaign.name)}</p>
    <p>${esc(r.evidence)}</p>
    <p><strong>Plan:</strong> ${esc(r.plan)}</p>
    <span class="src">Source: ${esc(r.source)}</span>
    ${extra}
  </article>`;
}

const HEALTH_CHIP: Record<Health, string> = {
  Healthy: "chip-good",
  Watch: "chip-warn",
  Fatigued: "chip-bad",
  Learning: "chip-accent",
};

/** Abstract artwork stands in for the creative's thumbnail. */
export function creativeArt(k: Creative): string {
  const h = k.hue;
  return `<svg class="tile-art" viewBox="0 0 160 100" aria-hidden="true">
    <defs><linearGradient id="g-${k.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h} 70% 62%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360} 65% 42%)"/>
    </linearGradient></defs>
    <rect width="160" height="100" fill="url(#g-${k.id})"/>
    <circle cx="${40 + (h % 80)}" cy="38" r="22" fill="hsl(${h} 90% 92% / .35)"/>
    <rect x="16" y="70" width="90" height="8" rx="4" fill="hsl(0 0% 100% / .7)"/>
    <rect x="16" y="82" width="56" height="6" rx="3" fill="hsl(0 0% 100% / .45)"/>
    ${k.format === "Video" ? `<circle cx="132" cy="24" r="12" fill="hsl(0 0% 0% / .35)"/><path d="M128 18v12l10-6z" fill="#fff"/>` : ""}
  </svg>`;
}

export function creativeTile(k: Creative): string {
  const campaign = CAMPAIGNS.find((c) => c.id === k.campaignId)!;
  const cpl = k.leads > 0 ? k.spend / k.leads : null;
  return `<article class="tile">
    ${creativeArt(k)}
    <div class="tile-body">
      <strong>${esc(k.name)}</strong>
      <span><span class="chip ${HEALTH_CHIP[k.health]}">${k.health}</span></span>
      <span class="subtle">${esc(k.format)} · ${PLATFORM_NAME[campaign.platform]}</span>
      <span>${money(k.spend)} · CTR ${percent(k.ctr)}</span>
      <span>${k.leads > 0 ? `${number(k.leads)} leads · ${money(cpl)} each` : "Awareness: no leads"}</span>
    </div>
  </article>`;
}

export function creativeTiles(list: Creative[] = CREATIVES): string {
  return `<div class="tiles">${list.map(creativeTile).join("")}</div>`;
}

/** Cost per lead by age (rows) and gender (columns), coloured against the target; values in text. */
export function heatmap(segments: Segment[]): string {
  const cell = (s: Segment) => {
    const cpl = s.leads > 0 ? s.spend / s.leads : null;
    const ratio = cpl === null ? 9 : cpl / TARGET_CPL;
    const band = ratio <= 0.9 ? "h1" : ratio <= 1.1 ? "h2" : ratio <= 1.5 ? "h3" : "h4";
    const word = ratio <= 0.9 ? "under target" : ratio <= 1.1 ? "on target" : "over target";
    return `<td class="${band}" title="${esc(`${s.gender} ${s.age}: ${money(cpl)}, ${word}`)}">${money(cpl)}<span class="sr-only">, ${word}</span></td>`;
  };
  return `<table class="heat"><caption class="sr-only">Cost per lead by age and gender</caption>
    <thead><tr><th scope="col" class="h-head">Age</th>${GENDERS.map((g) => `<th scope="col" class="h-head">${g}</th>`).join("")}</tr></thead>
    <tbody>${AGES.map(
      (age) =>
        `<tr><th scope="row" class="h-age">${age}</th>${GENDERS.map((g) =>
          cell(segments.find((s) => s.age === age && s.gender === g)!),
        ).join("")}</tr>`,
    ).join("")}</tbody>
  </table>
  <p class="subtle small heat-key">Green under the $${TARGET_CPL} target, amber up to 50% over, red beyond.</p>`;
}

export function ring(score: number, label: string): string {
  const r = 30;
  const len = 2 * Math.PI * r;
  const cls = score >= 85 ? "ok" : score >= 75 ? "" : "mid";
  return `<div class="score">
    <svg class="ring" viewBox="0 0 72 72" role="img" aria-label="${esc(label)}: ${score} out of 100">
      <circle class="track" cx="36" cy="36" r="${r}"/>
      <circle class="val ${cls}" cx="36" cy="36" r="${r}" stroke-dasharray="${(score / 100) * len} ${len}"/>
      <text x="36" y="42" text-anchor="middle">${score}</text>
    </svg>
    <span>${esc(label)}</span>
  </div>`;
}

export function auditScores(): string {
  return `<div class="scores">${AUDIT_AREAS.map((a) => ring(a.score, a.area)).join("")}</div>`;
}

export function confidenceBar(value: number): string {
  return `<svg class="conf" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
    <rect class="track" width="100" height="8" rx="4"/><rect width="${Math.max(2, value * 100)}" height="8" rx="4"/>
  </svg>`;
}

export function experimentItem(e: (typeof EXPERIMENTS)[number]): string {
  const fmt = (v: number) => (e.metric === "Click-through rate" ? percent(v) : money(v));
  return `<article class="exp">
    <div class="exp-head">
      <strong>${esc(e.name)}</strong>
      <span class="chip ${e.status === "Running" ? "chip-accent" : "chip-good"}">${e.status}</span>
    </div>
    <span class="subtle small">${esc(e.metric)} · ${esc(e.control.name)} ${fmt(e.control.value)} (${number(e.control.results)} results) vs ${esc(e.variant.name)} ${fmt(e.variant.value)} (${number(e.variant.results)})</span>
    ${confidenceBar(e.confidence)}
    <span class="small">Confidence ${Math.round(e.confidence * 100)}% · ${esc(e.verdict)}</span>
  </article>`;
}
