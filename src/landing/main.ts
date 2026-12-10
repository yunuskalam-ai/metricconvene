import "../styles/landing.css";
import { mountCombo } from "../shared/charts.ts";
import {
  audience,
  byDay,
  CREATIVES,
  EXPERIMENTS,
  FINDINGS,
  isoDay,
  lastDays,
  pacing,
  recommendations,
  rows,
  totals,
  type Platform,
} from "../shared/data.ts";
import { change, esc, money, number, percent, shortDate, signedPercent } from "../shared/format.ts";
import { bestShare, MARKETS, split } from "../shared/simulator.ts";
import { initThemeToggle } from "../shared/theme.ts";
import { auditScores, creativeTiles, experimentItem, heatmap, recItem } from "../shared/views.ts";

const today = isoDay(new Date());
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- Header menu ----

const menuBtn = $<HTMLButtonElement>(".menu-btn");
const nav = $("#site-nav");
menuBtn.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});
nav.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
  }
});

// ---- Hero preview ----

function animateNumber(el: HTMLElement, to: number, fmt: (v: number) => string) {
  if (reduced) {
    el.textContent = fmt(to);
    return;
  }
  const from = Number(el.dataset.v ?? 0);
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / 700);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = fmt(from + (to - from) * eased);
    if (t < 1) requestAnimationFrame(tick);
  };
  el.dataset.v = String(to);
  requestAnimationFrame(tick);
}

function renderHero(platform: Platform | "all") {
  const dates = lastDays(today, 30);
  const prev = lastDays(dates[0]!, 30);
  const now = totals(rows(dates, { platform }));
  const before = totals(rows(prev, { platform }));
  const kpis: [string, number | null, number | null, (v: number) => string, boolean][] = [
    ["Spend", now.spend, before.spend, (v) => money(Math.round(v)), false],
    ["Leads", now.leads, before.leads, (v) => number(Math.round(v)), true],
    ["Cost per lead", now.cpl, before.cpl, (v) => money(v), false],
    ["Qualified", now.qualified, before.qualified, (v) => number(Math.round(v)), true],
  ];
  const host = $("#hero-kpis");
  if (!host.children.length) {
    host.innerHTML = kpis
      .map(
        ([label]) => `<div><dt>${label}</dt><dd><span class="v"></span><small></small></dd></div>`,
      )
      .join("");
  }
  kpis.forEach(([, v, p, fmt, upIsGood], i) => {
    const box = host.children[i]!;
    animateNumber(box.querySelector<HTMLElement>(".v")!, v ?? 0, fmt);
    const d = v !== null && p !== null ? change(v, p) : null;
    const small = box.querySelector("small")!;
    small.textContent = signedPercent(d);
    const good = d !== null && Math.round(d * 1000) !== 0 && d > 0 === upIsGood;
    const bad = d !== null && Math.round(d * 1000) !== 0 && d > 0 !== upIsGood;
    small.className = good ? "good" : bad ? "bad" : "subtle";
  });
  const days = byDay(dates, rows(dates, { platform }));
  mountCombo($("#hero-chart"), {
    title: "Daily spend and leads, last 30 days",
    labels: days.map((d) => shortDate(d.date)),
    bars: {
      label: "Spend",
      values: days.map((d) => d.totals.spend),
      format: (v) => (v === null ? "–" : money(Math.round(v))),
    },
    line: {
      label: "Leads",
      values: days.map((d) => d.totals.leads),
      format: (v) => (v === null ? "–" : number(Math.round(v))),
    },
  });
}

document.querySelectorAll<HTMLButtonElement>("[data-hero-platform]").forEach((b, _, all) =>
  b.addEventListener("click", () => {
    all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderHero(b.dataset.heroPlatform as Platform | "all");
  }),
);
renderHero("all");

// ---- Product tour (tabs) ----

const rendered = new Set<string>();
const tourRender: Record<string, () => string | void> = {
  overview: () => {
    const dates = lastDays(today, 30);
    const t = totals(rows(dates, { platform: "all" }));
    const p = pacing(today);
    const host = $("#tour-overview");
    host.innerHTML = `<div class="mini-kpis">
        <div><span>Spend</span><strong>${money(t.spend)}</strong></div>
        <div><span>Leads</span><strong>${number(t.leads)}</strong></div>
        <div><span>Cost per lead</span><strong>${money(t.cpl)}</strong></div>
        <div><span>Click-through</span><strong>${percent(t.ctr)}</strong></div>
      </div>
      <div id="tour-chart"></div>
      <p class="small muted">Budget pacing: ${money(p.spent)} spent of ${money(p.budget)} this month; forecast ${money(p.forecast)} by month end.</p>`;
    const days = byDay(dates, rows(dates, { platform: "all" }));
    mountCombo($("#tour-chart"), {
      title: "Daily spend and cost per lead, last 30 days",
      labels: days.map((d) => shortDate(d.date)),
      bars: {
        label: "Spend",
        values: days.map((d) => d.totals.spend),
        format: (v) => (v === null ? "–" : money(Math.round(v))),
      },
      line: {
        label: "Cost per lead",
        values: days.map((d) => d.totals.cpl),
        format: (v) => money(v),
      },
    });
  },
  recs: () =>
    recommendations(today)
      .slice(0, 3)
      .map((r) => recItem(r))
      .join(""),
  creatives: () => creativeTiles(CREATIVES.slice(0, 6)),
  audiences: () => heatmap(audience()),
  website: () =>
    `${auditScores()}${FINDINGS.slice(0, 3)
      .map(
        (f) =>
          `<div class="rec"><div class="rec-head"><span class="chip ${f.severity === "high" ? "chip-bad" : "chip-warn"}">${f.severity === "high" ? "High" : "Medium"}</span><span class="chip plain">${esc(f.area)}</span></div><strong>${esc(f.title)}</strong><p>${esc(f.detail)}</p></div>`,
      )
      .join("")}`,
  experiments: () => EXPERIMENTS.map(experimentItem).join(""),
};

function renderPanel(key: string) {
  if (rendered.has(key)) return;
  rendered.add(key);
  const html = tourRender[key]?.();
  if (typeof html === "string") $(`#tour-${key}`).innerHTML = html;
}

const tabs = [...document.querySelectorAll<HTMLButtonElement>('.tour-tabs [role="tab"]')];
function select(tab: HTMLButtonElement, focus = false) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")!)!.hidden = !on;
  }
  renderPanel(tab.id.replace("tab-", ""));
  if (focus) tab.focus();
  tab.scrollIntoView({ block: "nearest", inline: "nearest" });
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => select(t));
  t.addEventListener("keydown", (e) => {
    const k = e.key;
    let next = -1;
    if (k === "ArrowRight") next = (i + 1) % tabs.length;
    if (k === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    if (k === "Home") next = 0;
    if (k === "End") next = tabs.length - 1;
    if (next >= 0) {
      e.preventDefault();
      select(tabs[next]!, true);
    }
  });
});
renderPanel("overview");

// ---- Reveal on scroll, and the How it works steps ----

const steps = [...document.querySelectorAll<HTMLLIElement>(".step")];
let stepTimer: number | undefined;
function activate(i: number) {
  steps.forEach((s, j) => {
    s.classList.toggle("active", j === i);
    s.querySelector("button")!.setAttribute("aria-expanded", String(j === i));
  });
}
function cycle() {
  if (reduced || stepTimer) return;
  let i = 0;
  activate(0);
  stepTimer = window.setInterval(() => activate((i = (i + 1) % steps.length)), 2600);
}
steps.forEach((s, i) =>
  s.querySelector("button")!.addEventListener("click", () => {
    window.clearInterval(stepTimer);
    stepTimer = -1; // a click stops the tour for good
    activate(i);
  }),
);
activate(0);

const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      if (e.target.id === "steps") cycle();
      io.unobserve(e.target);
    }
  },
  { threshold: 0.15 },
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// ---- Simulator ----

const budgetSel = $<HTMLSelectElement>("#sim-budget");
const share = $<HTMLInputElement>("#sim-share");
$("#sim-a-name").textContent = MARKETS[0].name;
$("#sim-a-label").textContent = MARKETS[0].name;
$("#sim-b-label").textContent = MARKETS[1].name;

function renderSim() {
  const budget = Number(budgetSel.value);
  const s = split(budget, Number(share.value) / 100);
  const best = split(budget, bestShare(budget));
  $("#sim-a").textContent = money(s.a);
  $("#sim-b").textContent = money(s.b);
  $("#sim-a-leads").textContent = `${number(Math.round(s.leadsA))} leads`;
  $("#sim-b-leads").textContent = `${number(Math.round(s.leadsB))} leads`;
  share.setAttribute("aria-valuetext", `${share.value}% to ${MARKETS[0].name}`);
  const gap = Math.round(best.leads - s.leads);
  $("#sim-out").innerHTML =
    `<strong>${number(Math.round(s.leads))} leads</strong> at ${money(s.cpl)} each.
    ${gap > 0 ? `<span class="muted">The best split would add about ${number(gap)} more.</span>` : `<span class="good">This is the best split for this budget.</span>`}`;
}
share.addEventListener("input", renderSim);
budgetSel.addEventListener("change", renderSim);
$("#sim-best").addEventListener("click", () => {
  share.value = String(Math.round(bestShare(Number(budgetSel.value)) * 100));
  renderSim();
});
renderSim();

// ---- Roles ----

const ROLES: Record<string, { title: string; text: string; points: string[] }> = {
  analyst: {
    title: "Analysts get every detail",
    text: "Every figure, every breakdown and the evidence behind each suggestion, in one place.",
    points: [
      "Campaign, ad set, ad and creative drilldowns",
      "Custom metrics from base measures",
      "Saved and shared views, CSV and Excel exports",
      "Change log and notes beside the charts",
    ],
  },
  manager: {
    title: "Managers steer the budget",
    text: "Where the money goes, whether it pays, and what to do about it this week.",
    points: [
      "Targets and alerts on cost per lead",
      "Monthly budget pacing with a month-end forecast",
      "Scale, Cut, Test and Fix recommendations",
      "Experiments with a clear verdict",
    ],
  },
  executive: {
    title: "Executives get the answer at a glance",
    text: "The headline numbers, their direction and the few things that need a decision.",
    points: [
      "One overview across every platform",
      "A weekly summary by email, written in plain words",
      "Scheduled reports to the people who need them",
      "Revenue and cost per customer once a CRM is connected",
    ],
  },
};

function renderRole(key: string) {
  const r = ROLES[key]!;
  $("#role-card").innerHTML = `<div><h3>${esc(r.title)}</h3><p class="muted">${esc(r.text)}</p>
      <a class="btn btn-primary" href="./demo/">See it in the demo</a></div>
    <ul class="ticks">${r.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
}
document.querySelectorAll<HTMLButtonElement>("[data-role]").forEach((b, _, all) =>
  b.addEventListener("click", () => {
    all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    renderRole(b.dataset.role!);
  }),
);
renderRole("analyst");

initThemeToggle();
