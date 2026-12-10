import "../styles/demo.css";
import { barList, mountCombo, sparkline } from "../shared/charts.ts";
import {
  audience,
  byCampaign,
  byDay,
  CAMPAIGNS,
  CHANNELS,
  CREATIVES,
  EXPERIMENTS,
  FINDINGS,
  isoDay,
  lastDays,
  MONTHLY_BUDGET,
  pacing,
  PLATFORM_NAME,
  recommendations,
  rows,
  TARGET_CPL,
  totals,
  type Campaign,
  type Health,
  type Platform,
  type Totals,
} from "../shared/data.ts";
import { change, esc, money, number, percent, shortDate, signedPercent } from "../shared/format.ts";
import { initThemeToggle } from "../shared/theme.ts";
import {
  auditScores,
  creativeTile,
  experimentItem,
  heatmap,
  platformChip,
  recItem,
} from "../shared/views.ts";
import { canSee, PAGES, ROLES, type Role } from "./roles.ts";

const app = document.getElementById("app")!;
const today = isoDay(new Date());
const ROLE_KEY = "mc-demo-role";

// ---------------------------------------------------------------- state

const state = {
  role: (sessionStorage.getItem(ROLE_KEY) as Role | null) ?? null,
  days: 30,
  platform: "all" as Platform | "all",
  sort: { key: "spend" as keyof Totals, dir: -1 },
  recFilter: "All",
  recStatus: new Map<string, string>(),
  findingStatus: new Map<number, string>(),
  creativeSort: "spend",
  creativeHealth: "all" as Health | "all",
};

if (state.role && !(state.role in ROLES)) state.role = null;

// ---------------------------------------------------------------- helpers

let toastTimer: number | undefined;
function toast(text: string) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = text;
  document.body.append(el);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.remove(), 3200);
}

const ICONS: Record<string, string> = {
  overview: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',
  recommendations:
    '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.4.3.5.7.5 1.1v1h6v-1c0-.4.2-.8.5-1.1A6 6 0 0 0 12 3z"/>',
  creatives:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  audiences:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 11a3 3 0 1 0 0-6M21 20a6 6 0 0 0-4-5.7"/>',
  website:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  experiments:
    '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 10h.1a2 2 0 0 1 0 4H21a1.7 1.7 0 0 0-1.6 1z"/>',
};

const icon = (key: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[key] ?? ""}</svg>`;

const LOGO = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" class="logo-bg"/><path d="M8 22V14M13 22V10M18 22V16M23 22V8" class="logo-bars"/></svg>`;

const THEME_BTN = `<button class="icon-btn" type="button" data-theme-toggle>
  <svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
  <svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
</button>`;

function route(): string {
  return location.hash.replace(/^#\/?/, "") || "overview";
}

function deltaHtml(now: number | null, before: number | null, upIsGood: boolean) {
  const d = now !== null && before !== null ? change(now, before) : null;
  const flat = d === null || Math.round(d * 1000) === 0;
  const cls = flat ? "subtle" : d! > 0 === upIsGood ? "good" : "bad";
  return `<span class="delta ${cls}">${signedPercent(d)} <span class="subtle">vs previous ${state.days} days</span></span>`;
}

// ---------------------------------------------------------------- sign-in

function renderSignIn() {
  document.title = "Sign in · MetricConvene demo";
  app.innerHTML = `<div class="signin">
    <section class="signin-brand">
      <a class="brand" href="../">${LOGO}<span>MetricConvene</span></a>
      <h1>Every ad platform, one honest picture.</h1>
      <ul>
        <li>Meta Ads, Google Ads and Google Analytics 4 in one model</li>
        <li>Recommendations with their evidence and a cited source</li>
        <li>Creative health, audiences and a weekly website audit</li>
        <li>Budget pacing, experiments and scheduled reports</li>
      </ul>
      <p class="small">Sample data only. Nothing you do here is sent anywhere or saved.</p>
    </section>
    <main class="signin-main" id="content">
      <div class="signin-card card">
        <h2>Sign in to the demo</h2>
        <p class="muted small">Choose a role to see what that person sees. You can switch at any time.</p>
        <div class="role-list">
          ${(Object.keys(ROLES) as Role[])
            .map(
              (r) => `<button class="role-btn" type="button" data-signin="${r}">
                <span class="avatar" aria-hidden="true">${ROLES[r].initials}</span>
                <span><strong>Sign in as ${ROLES[r].label}</strong><small>${esc(ROLES[r].summary)}</small></span>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
              </button>`,
            )
            .join("")}
        </div>
        <p class="subtle small">The real product signs in with Microsoft Entra ID or Google Workspace, and new people wait for an admin's approval.</p>
        <p class="small"><a href="../">← Back to the product page</a></p>
      </div>
    </main>
  </div>`;
  app.querySelectorAll<HTMLButtonElement>("[data-signin]").forEach((b) =>
    b.addEventListener("click", () => {
      state.role = b.dataset.signin as Role;
      sessionStorage.setItem(ROLE_KEY, state.role);
      location.hash = "#/overview";
      render();
      document.querySelector<HTMLElement>("#content h1")?.focus();
    }),
  );
}

// ---------------------------------------------------------------- shell

function renderShell(page: string) {
  const role = state.role!;
  const user = ROLES[role];
  const groups = [...new Set(PAGES.map((p) => p.group))];
  app.innerHTML = `<div class="shell">
    <aside class="sidebar" id="sidebar" aria-label="Sidebar">
      <a class="brand" href="../">${LOGO}<span>MetricConvene</span></a>
      ${groups
        .map((g) => {
          const items = PAGES.filter((p) => p.group === g && canSee(role, p.key));
          if (!items.length) return "";
          return `<nav class="nav-group" aria-label="${g}"><h2>${g}</h2><ul>${items
            .map(
              (p) =>
                `<li><a href="#/${p.key}" ${p.key === page ? 'aria-current="page"' : ""}>${icon(p.key)}${p.label}</a></li>`,
            )
            .join("")}</ul></nav>`;
        })
        .join("")}
      <p class="sidebar-foot">Demo build · sample data refreshed daily in your browser.</p>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <button class="icon-btn menu-toggle" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Open menu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
        <span class="chip chip-warn demo-flag">Demo · sample data · changes are not saved</span>
        <div class="topbar-right">
          ${THEME_BTN}
          <div class="account">
            <button type="button" aria-expanded="false" aria-controls="account-menu" aria-label="Account menu">
              <span class="avatar" aria-hidden="true">${user.initials}</span><span>${esc(user.name)}</span>
            </button>
            <div class="account-menu card" id="account-menu" hidden>
              <p><strong>${esc(user.name)}</strong><br><span class="muted">${esc(user.email)}</span></p>
              <p><span class="chip chip-accent plain">${user.label}</span></p>
              <p class="subtle small">Time zone: UTC · Currency: USD</p>
              <button class="btn" type="button" data-signout>Switch role</button>
            </div>
          </div>
        </div>
      </header>
      <main class="content" id="content" tabindex="-1"></main>
    </div>
  </div>`;

  const sidebar = app.querySelector<HTMLElement>("#sidebar")!;
  const toggle = app.querySelector<HTMLButtonElement>(".menu-toggle")!;
  const close = () => {
    sidebar.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    document.querySelector(".scrim")?.remove();
  };
  toggle.addEventListener("click", () => {
    sidebar.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
    const scrim = document.createElement("div");
    scrim.className = "scrim";
    scrim.addEventListener("click", close);
    document.body.append(scrim);
    sidebar.querySelector("a")?.focus();
  });
  sidebar.addEventListener("click", (e) => {
    if ((e.target as Element).closest("a")) close();
  });
  sidebar.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      close();
      toggle.focus();
    }
  });

  const accBtn = app.querySelector<HTMLButtonElement>(".account > button")!;
  const accMenu = app.querySelector<HTMLElement>("#account-menu")!;
  accBtn.addEventListener("click", () => {
    accMenu.hidden = !accMenu.hidden;
    accBtn.setAttribute("aria-expanded", String(!accMenu.hidden));
  });
  app.querySelector("[data-signout]")!.addEventListener("click", () => {
    sessionStorage.removeItem(ROLE_KEY);
    state.role = null;
    history.replaceState(null, "", location.pathname);
    render();
  });
  initThemeToggle();
}

// ---------------------------------------------------------------- pages

function filterBar() {
  return `<div class="filters" role="group" aria-label="Filters">
    <label class="field">Period
      <select class="select" data-days>
        ${[7, 30, 90].map((d) => `<option value="${d}" ${d === state.days ? "selected" : ""}>Last ${d} days</option>`).join("")}
      </select>
    </label>
    <div class="field"><span id="platform-label">Platform</span>
      <div class="seg" role="group" aria-labelledby="platform-label">
        ${(["all", "meta", "google"] as const)
          .map(
            (p) =>
              `<button type="button" data-platform="${p}" aria-pressed="${state.platform === p}">${p === "all" ? "All" : PLATFORM_NAME[p]}</button>`,
          )
          .join("")}
      </div>
    </div>
  </div>`;
}

function wireFilters(host: HTMLElement, rerender: () => void) {
  host.querySelector<HTMLSelectElement>("[data-days]")?.addEventListener("change", (e) => {
    state.days = Number((e.target as HTMLSelectElement).value);
    rerender();
  });
  host.querySelectorAll<HTMLButtonElement>("[data-platform]").forEach((b) =>
    b.addEventListener("click", () => {
      state.platform = b.dataset.platform as Platform | "all";
      rerender();
    }),
  );
}

function overview(host: HTMLElement) {
  const dates = lastDays(today, state.days);
  const prev = lastDays(dates[0]!, state.days);
  const filter = { platform: state.platform };
  const list = rows(dates, filter);
  const now = totals(list);
  const before = totals(rows(prev, filter));
  const days = byDay(dates, list);
  const pace = pacing(today);

  const kpi = (
    label: string,
    value: string,
    n: number | null,
    b: number | null,
    up: boolean,
    series: number[],
  ) =>
    `<div class="kpi card"><span class="label">${label}</span><span class="value">${value}</span>${deltaHtml(n, b, up)}${sparkline(series)}</div>`;

  const camps = byCampaign(list, filter).sort((a, b) => {
    const k = state.sort.key;
    return ((a.totals[k] ?? -1) as number) > ((b.totals[k] ?? -1) as number)
      ? state.sort.dir
      : -state.sort.dir;
  });
  const col = (key: keyof Totals, label: string) =>
    `<th scope="col" aria-sort="${state.sort.key === key ? (state.sort.dir < 0 ? "descending" : "ascending") : "none"}"><button type="button" class="sort" data-sort="${key}">${label}</button></th>`;
  const platforms = (["meta", "google"] as const).filter(
    (p) => state.platform === "all" || state.platform === p,
  );

  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Overview</h1>
      <p>Last ${state.days} full days to ${shortDate(dates.at(-1)!)} · USD · ${state.platform === "all" ? "all platforms" : PLATFORM_NAME[state.platform]}</p></div></div>
    ${filterBar()}
    <section class="kpis" aria-label="Headline figures">
      ${kpi(
        "Spend",
        money(now.spend),
        now.spend,
        before.spend,
        false,
        days.map((d) => d.totals.spend),
      )}
      ${kpi(
        "Leads",
        number(now.leads),
        now.leads,
        before.leads,
        true,
        days.map((d) => d.totals.leads),
      )}
      ${kpi(
        "Cost per lead",
        money(now.cpl),
        now.cpl,
        before.cpl,
        false,
        days.map((d) => d.totals.cpl ?? 0),
      )}
      ${kpi(
        "Qualified leads",
        number(now.qualified),
        now.qualified,
        before.qualified,
        true,
        days.map((d) => d.totals.qualified),
      )}
      ${kpi(
        "Cost per qualified lead",
        money(now.cpql),
        now.cpql,
        before.cpql,
        false,
        days.map((d) => d.totals.cpql ?? 0),
      )}
      ${kpi(
        "Click-through rate",
        percent(now.ctr),
        now.ctr,
        before.ctr,
        true,
        days.map((d) => d.totals.ctr ?? 0),
      )}
    </section>
    <div class="grid-2">
      <section class="panel card" aria-labelledby="trend-h"><h2 id="trend-h">Spend and leads by day</h2><p class="sub">Hover or use the arrow keys on the chart for each day.</p><div id="ov-chart"></div></section>
      <section class="panel card" aria-labelledby="pace-h"><h2 id="pace-h">Budget pacing</h2><p class="sub">This month, all platforms</p>${pacingHtml(pace)}</section>
    </div>
    <section class="panel card" aria-labelledby="plat-h"><h2 id="plat-h">By platform</h2><p class="sub">Totals from each platform's own sums.</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table"><table class="data"><thead><tr><th scope="col">Platform</th><th scope="col">Spend</th><th scope="col">Leads</th><th scope="col">Cost per lead</th><th scope="col">Click-through</th><th scope="col">Share of spend</th></tr></thead><tbody>
      ${platforms
        .map((p) => {
          const t = totals(
            list.filter((r) => CAMPAIGNS.find((k) => k.id === r.campaignId)!.platform === p),
          );
          return `<tr><td>${platformChip(p)}</td><td>${money(t.spend)}</td><td>${number(t.leads)}</td><td>${money(t.cpl)}</td><td>${percent(t.ctr)}</td><td>${percent(now.spend ? t.spend / now.spend : null, 1)}</td></tr>`;
        })
        .join("")}
      </tbody></table></div></section>
    <section class="panel card" aria-labelledby="camp-h"><h2 id="camp-h">Campaigns</h2><p class="sub">Select a column to sort, or a campaign to open its details. Target cost per lead: ${money(TARGET_CPL)}.</p>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table"><table class="data"><thead><tr><th scope="col">Campaign</th>${col("spend", "Spend")}${col("leads", "Leads")}${col("cpl", "Cost per lead")}${col("qualified", "Qualified")}${col("ctr", "CTR")}</tr></thead><tbody>
      ${camps
        .map(
          ({ campaign: c, totals: t }) =>
            `<tr><td><button type="button" class="linkish" data-campaign="${c.id}">${esc(c.name)}</button><br><span class="subtle small">${PLATFORM_NAME[c.platform]} · ${esc(c.market)}${c.goal === "awareness" ? " · Awareness" : ""}</span></td>
            <td>${money(t.spend)}</td><td>${c.goal === "awareness" ? "–" : number(t.leads)}</td>
            <td class="${t.cpl !== null && t.cpl > TARGET_CPL ? "bad" : ""}">${c.goal === "awareness" ? "–" : money(t.cpl)}</td>
            <td>${c.goal === "awareness" ? "–" : number(t.qualified)}</td><td>${percent(t.ctr)}</td></tr>`,
        )
        .join("")}
      </tbody></table></div></section>`;

  mountCombo(host.querySelector("#ov-chart")!, {
    title: `Daily spend and leads, last ${state.days} days`,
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
  wireFilters(host, () => overview(host));
  host.querySelectorAll<HTMLButtonElement>("[data-sort]").forEach((b) =>
    b.addEventListener("click", () => {
      const key = b.dataset.sort as keyof Totals;
      state.sort = { key, dir: state.sort.key === key ? -state.sort.dir : -1 };
      overview(host);
      host.querySelector<HTMLButtonElement>(`[data-sort="${key}"]`)?.focus();
    }),
  );
  host
    .querySelectorAll<HTMLButtonElement>("[data-campaign]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        openCampaign(CAMPAIGNS.find((c) => c.id === b.dataset.campaign)!),
      ),
    );
}

function pacingHtml(p: ReturnType<typeof pacing>) {
  const spentW = Math.min(100, (p.spent / p.budget) * 100);
  const fcW = Math.min(100, (p.forecast / p.budget) * 100);
  const over = p.forecast > p.budget;
  return `<div class="pace">
    <svg class="pace-bar" viewBox="0 0 100 12" preserveAspectRatio="none" role="img" aria-label="${money(p.spent)} spent of ${money(p.budget)}">
      <rect class="track" width="100" height="12" rx="6"/><rect width="${spentW}" height="12" rx="6"/><rect class="mark" x="${Math.max(0, fcW - 0.5)}" width="1" height="12"/>
    </svg>
    <dl>
      <dt>Spent so far (${p.elapsed} of ${p.daysInMonth} days)</dt><dd>${money(p.spent)}</dd>
      <dt>Monthly budget</dt><dd>${money(p.budget)}</dd>
      <dt>Month-end forecast</dt><dd class="${over ? "bad" : "good"}">${money(p.forecast)}</dd>
    </dl>
    <p class="small ${over ? "bad" : "muted"}">${over ? `On course to overspend by ${money(p.forecast - p.budget)}.` : `On course to finish ${money(p.budget - p.forecast)} under budget.`} The thin mark on the bar is the forecast.</p>
  </div>`;
}

function openCampaign(c: Campaign) {
  const dates = lastDays(today, state.days);
  const list = rows(dates, { platform: "all", campaignIds: [c.id] });
  const t = totals(list);
  const days = byDay(dates, list);
  const recs = recommendations(today).filter((r) => r.campaign.id === c.id);
  const dlg = document.createElement("dialog");
  dlg.className = "drawer";
  dlg.setAttribute("aria-labelledby", "drawer-h");
  dlg.innerHTML = `<div class="drawer-head"><div>${platformChip(c.platform)} <span class="chip plain">${esc(c.market)}</span> <span class="chip plain">${c.funnel}</span><h2 id="drawer-h">${esc(c.name)}</h2></div>
      <button class="icon-btn" type="button" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="drawer-body">
      <section class="kpis">
        <div class="kpi card"><span class="label">Spend</span><span class="value">${money(t.spend)}</span></div>
        <div class="kpi card"><span class="label">${c.goal === "awareness" ? "Impressions" : "Leads"}</span><span class="value">${c.goal === "awareness" ? number(t.impressions) : number(t.leads)}</span></div>
        <div class="kpi card"><span class="label">${c.goal === "awareness" ? "CPM" : "Cost per lead"}</span><span class="value">${c.goal === "awareness" ? money(t.cpm) : money(t.cpl)}</span></div>
        <div class="kpi card"><span class="label">Click-through</span><span class="value">${percent(t.ctr)}</span></div>
      </section>
      <section class="panel card"><h3>Day by day</h3><div id="drawer-chart"></div></section>
      <section class="panel card"><h3>Suggested actions</h3>${recs.length ? recs.map((r) => recItem(r)).join("") : '<p class="muted small">No rule fires for this campaign in the last 14 days.</p>'}</section>
    </div>`;
  document.body.append(dlg);
  mountCombo(dlg.querySelector("#drawer-chart")!, {
    title: `Daily spend and ${c.goal === "awareness" ? "impressions" : "leads"}`,
    labels: days.map((d) => shortDate(d.date)),
    bars: {
      label: "Spend",
      values: days.map((d) => d.totals.spend),
      format: (v) => (v === null ? "–" : money(Math.round(v))),
    },
    line:
      c.goal === "awareness"
        ? {
            label: "Impressions",
            values: days.map((d) => d.totals.impressions),
            format: (v) => (v === null ? "–" : number(v)),
          }
        : {
            label: "Leads",
            values: days.map((d) => d.totals.leads),
            format: (v) => (v === null ? "–" : number(v)),
          },
  });
  const opener = document.activeElement as HTMLElement | null;
  dlg.addEventListener("close", () => {
    dlg.remove();
    opener?.focus();
  });
  dlg.querySelector("[data-close]")!.addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  dlg.showModal();
}

function recommendationsPage(host: HTMLElement) {
  const canAct = state.role !== "viewer";
  const all = recommendations(today);
  const list = state.recFilter === "All" ? all : all.filter((r) => r.action === state.recFilter);
  const note = (r: (typeof all)[number]) =>
    `<div class="ai-note">${esc(
      r.action === "Scale"
        ? `${r.campaign.name} is bringing leads well under target with steady volume, so a gradual budget rise is the low-risk way to get more of them.`
        : r.action === "Cut"
          ? `${r.campaign.name} is costing far more per lead than the target; moving budget away protects the month's results.`
          : r.action === "Test"
            ? `People have seen this creative many times and are clicking it less, so fresh variants should recover the click-through rate.`
            : `${r.campaign.name} is above target but not by enough to cut; the usual causes are overlapping audiences and tired creatives.`,
    )}<span>Written by the template text in this demo · the product uses a local AI model, numbers checked</span></div>`;
  const actions = (id: string) => {
    const status = state.recStatus.get(id) ?? "New";
    if (!canAct)
      return `<div class="rec-actions"><span class="chip plain">${status}</span><span class="subtle small">Viewers can read recommendations but not change them.</span></div>`;
    return `<div class="rec-actions"><span class="chip ${status === "Done" ? "chip-good" : status === "Dismissed" ? "plain" : "chip-accent"}">${status}</span>
      ${status !== "Accepted" && status !== "Done" ? `<button class="btn" type="button" data-act="Accepted" data-id="${id}">Accept</button>` : ""}
      ${status !== "Done" ? `<button class="btn btn-primary" type="button" data-act="Done" data-id="${id}">Mark as done</button>` : `<span class="subtle small">Measuring: the result shows after 14 days.</span>`}
      ${status !== "Dismissed" && status !== "Done" ? `<button class="btn" type="button" data-act="Dismissed" data-id="${id}">Dismiss</button>` : ""}
      ${status !== "New" ? `<button class="btn" type="button" data-act="New" data-id="${id}">Undo</button>` : ""}</div>`;
  };
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Recommendations</h1><p>Rules over the last 14 days, most important first. Each cites its playbook source.</p></div></div>
    <div class="toolbar"><div class="seg" role="group" aria-label="Action">${[
      "All",
      "Scale",
      "Cut",
      "Test",
      "Fix",
    ]
      .map(
        (a) =>
          `<button type="button" data-filter="${a}" aria-pressed="${state.recFilter === a}">${a}</button>`,
      )
      .join("")}</div><span class="subtle small">${list.length} shown</span></div>
    ${list.length ? list.map((r) => recItem(r, `${note(r)}${actions(r.id)}`).replace('class="rec"', 'class="rec card"')).join("") : '<div class="empty">No recommendations of this kind right now.</div>'}`;
  host.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      state.recFilter = b.dataset.filter!;
      recommendationsPage(host);
    }),
  );
  host.querySelectorAll<HTMLButtonElement>("[data-act]").forEach((b) =>
    b.addEventListener("click", () => {
      state.recStatus.set(b.dataset.id!, b.dataset.act!);
      recommendationsPage(host);
      toast(
        b.dataset.act === "New"
          ? "Back to New."
          : `Marked ${b.dataset.act!.toLowerCase()}. In the demo this lasts until you reload.`,
      );
    }),
  );
}

function creativesPage(host: HTMLElement) {
  const order: Record<Health, number> = { Fatigued: 0, Watch: 1, Learning: 2, Healthy: 3 };
  const list = CREATIVES.filter(
    (k) => state.creativeHealth === "all" || k.health === state.creativeHealth,
  ).sort((a, b) =>
    state.creativeSort === "health"
      ? order[a.health] - order[b.health]
      : state.creativeSort === "ctr"
        ? b.ctr - a.ctr
        : state.creativeSort === "leads"
          ? b.leads - a.leads
          : b.spend - a.spend,
  );
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Creatives</h1><p>Every creative with its figures summed across the ads that use it · last 30 days</p></div></div>
    <div class="filters">
      <label class="field">Sort by<select class="select" data-csort>
        ${[
          ["spend", "Spend"],
          ["leads", "Leads"],
          ["ctr", "Click-through rate"],
          ["health", "Health (worst first)"],
        ]
          .map(
            ([v, l]) =>
              `<option value="${v}" ${state.creativeSort === v ? "selected" : ""}>${l}</option>`,
          )
          .join("")}
      </select></label>
      <label class="field">Health<select class="select" data-chealth>
        ${["all", "Healthy", "Watch", "Fatigued", "Learning"]
          .map(
            (v) =>
              `<option value="${v}" ${state.creativeHealth === v ? "selected" : ""}>${v === "all" ? "Any" : v}</option>`,
          )
          .join("")}
      </select></label>
    </div>
    ${list.length ? `<div class="tiles">${list.map(creativeTile).join("")}</div>` : '<div class="empty">No creatives with this health label.</div>'}`;
  host.querySelector<HTMLSelectElement>("[data-csort]")!.addEventListener("change", (e) => {
    state.creativeSort = (e.target as HTMLSelectElement).value;
    creativesPage(host);
  });
  host.querySelector<HTMLSelectElement>("[data-chealth]")!.addEventListener("change", (e) => {
    state.creativeHealth = (e.target as HTMLSelectElement).value as Health | "all";
    creativesPage(host);
  });
}

function audiencesPage(host: HTMLElement) {
  const segs = audience();
  const rowsHtml = segs
    .map((s) => {
      const cpl = s.leads ? s.spend / s.leads : null;
      const gap = cpl === null ? null : cpl / TARGET_CPL - 1;
      return `<tr><td>${s.gender}, ${s.age}</td><td>${money(s.spend)}</td><td>${number(s.leads)}</td><td>${money(cpl)}</td>
        <td class="${gap !== null && gap > 0 ? "bad" : "good"}">${gap === null ? "–" : signedPercent(gap)}</td></tr>`;
    })
    .join("");
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Audiences</h1><p>Lead-generation campaigns, last 30 days · Meta age and gender breakdown</p></div></div>
    <div class="grid-2">
      <section class="panel card" aria-labelledby="heat-h"><h2 id="heat-h">Cost per lead by age and gender</h2><p class="sub">Against the ${money(TARGET_CPL)} target.</p>${heatmap(segs)}</section>
      <section class="panel card" aria-labelledby="read-h"><h2 id="read-h">How to read it</h2>
        <p class="small muted">The cheapest leads come from people aged 25 to 44. The oldest and youngest groups cost well over target: narrow their age range or give them their own creative before raising spend.</p>
        <p class="small subtle">Segments add up to the campaigns' totals for the period.</p></section>
    </div>
    <section class="panel card" aria-labelledby="seg-h"><h2 id="seg-h">All segments</h2>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table"><table class="data"><thead><tr><th scope="col">Segment</th><th scope="col">Spend</th><th scope="col">Leads</th><th scope="col">Cost per lead</th><th scope="col">vs target</th></tr></thead><tbody>${rowsHtml}</tbody></table></div></section>`;
}

function websitePage(host: HTMLElement) {
  const canAct = state.role !== "viewer";
  const findings = FINDINGS.map((f, i) => {
    const status = state.findingStatus.get(i) ?? "Open";
    return `<article class="rec card"><div class="rec-head"><span class="chip ${f.severity === "high" ? "chip-bad" : f.severity === "medium" ? "chip-warn" : "plain"}">${f.severity === "high" ? "High" : f.severity === "medium" ? "Medium" : "Low"}</span><span class="chip plain">${esc(f.area)}</span><span class="chip ${status === "Fixed" ? "chip-good" : "chip-accent"}">${status}</span></div>
      <strong>${esc(f.title)}</strong><p>${esc(f.detail)}</p>
      ${canAct ? `<div class="rec-actions">${status === "Open" ? `<button class="btn" type="button" data-finding="${i}" data-to="In progress">Start</button><button class="btn" type="button" data-finding="${i}" data-to="Fixed">Mark fixed</button>` : `<button class="btn" type="button" data-finding="${i}" data-to="Open">Reopen</button>`}</div>` : ""}
    </article>`;
  }).join("");
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Website</h1><p>Google Analytics 4 visits and the weekly site audit · last 30 days</p></div></div>
    <div class="grid-2">
      <section class="panel card" aria-labelledby="ch-h"><h2 id="ch-h">Sessions by channel</h2><p class="sub">With key events (conversions) for each.</p>
        ${barList(
          CHANNELS.map((c) => ({
            label: c.name,
            value: c.sessions,
            note: `${number(c.keyEvents)} key events · ${percent(c.keyEvents / c.sessions)}`,
          })),
          (v) => number(v),
        )}</section>
      <section class="panel card" aria-labelledby="sc-h"><h2 id="sc-h">Site health</h2><p class="sub">Score per area, 0 to 100, weighted by visits.</p>${auditScores()}</section>
    </div>
    <h2 class="small subtle">Open findings, ranked by the visits they affect</h2>
    ${findings}`;
  host.querySelectorAll<HTMLButtonElement>("[data-finding]").forEach((b) =>
    b.addEventListener("click", () => {
      state.findingStatus.set(Number(b.dataset.finding), b.dataset.to!);
      websitePage(host);
      toast(`Finding marked ${b.dataset.to!.toLowerCase()}. The next audit run verifies it.`);
    }),
  );
}

function experimentsPage(host: HTMLElement) {
  const canAct = state.role !== "viewer";
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Experiments</h1><p>One change tested against a control. A verdict waits for 7 days and 30 results in each arm.</p></div>
      ${canAct ? '<button class="btn btn-primary" type="button" data-new>Start an experiment</button>' : ""}</div>
    ${EXPERIMENTS.map((e) => experimentItem(e).replace('class="exp"', 'class="exp card"')).join("")}`;
  host
    .querySelector("[data-new]")
    ?.addEventListener("click", () =>
      toast(
        "In the product you pick the metric, the arms and the dates here. The demo keeps the samples fixed.",
      ),
    );
}

function settingsPage(host: HTMLElement) {
  const conns = [
    ["Meta Ads", "meta", "2 ad accounts · synced 2 hours ago"],
    ["Google Ads", "google", "3 client accounts via the Ads Script export · synced 5 hours ago"],
    ["Google Analytics 4", "accent", "1 property · synced 1 hour ago"],
    ["Search Console", "accent", "1 site · synced 6 hours ago"],
  ];
  host.innerHTML = `<div class="page-head"><div><h1 tabindex="-1">Settings</h1><p>Owners and admins only. Connections, targets and people.</p></div></div>
    <section class="panel card" aria-labelledby="conn-h"><h2 id="conn-h">Connections</h2><p class="sub">Read-only access; credentials are encrypted and never shown again.</p>
      ${conns.map(([name, cls, note]) => `<div class="conn"><div><span class="chip chip-${cls}">${name}</span><p class="small muted">${note}</p></div><span class="chip chip-good">Active</span></div>`).join("")}
      <div class="conn"><div><span class="chip plain">CRM</span><p class="small muted">Salesforce or HubSpot revenue: coming next.</p></div><button class="btn" type="button" data-demo-save>Connect</button></div>
    </section>
    <section class="panel card" aria-labelledby="tgt-h"><h2 id="tgt-h">Targets and budget</h2><p class="sub">Used by alerts, recommendations and pacing.</p>
      <form class="form-grid" data-targets>
        <label class="field">Target cost per lead (USD)<input class="input" type="number" min="1" step="0.01" value="${TARGET_CPL}" required></label>
        <label class="field">Monthly budget (USD)<input class="input" type="number" min="0" step="100" value="${MONTHLY_BUDGET}" required></label>
        <button class="btn btn-primary" type="submit">Save</button>
      </form></section>
    <section class="panel card" aria-labelledby="ppl-h"><h2 id="ppl-h">Users and roles</h2>
      <div class="table-wrap" tabindex="0" role="region" aria-label="Scrollable table"><table class="data"><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Last sign-in</th></tr></thead><tbody>
      ${(Object.keys(ROLES) as Role[]).map((r) => `<tr><td>${esc(ROLES[r].name)}<br><span class="subtle small">${esc(ROLES[r].email)}</span></td><td>${ROLES[r].label}</td><td>Today</td></tr>`).join("")}
      </tbody></table></div></section>`;
  host.querySelector<HTMLFormElement>("[data-targets]")!.addEventListener("submit", (e) => {
    e.preventDefault();
    toast(
      "Saved for this demo session only. In the product the change is audited with its old and new value.",
    );
  });
  host
    .querySelector("[data-demo-save]")!
    .addEventListener("click", () => toast("CRM connections arrive in the next release."));
}

const RENDER: Record<string, (host: HTMLElement) => void> = {
  overview,
  recommendations: recommendationsPage,
  creatives: creativesPage,
  audiences: audiencesPage,
  website: websitePage,
  experiments: experimentsPage,
  settings: settingsPage,
};

// ---------------------------------------------------------------- router

function render() {
  if (!state.role) {
    renderSignIn();
    return;
  }
  let page = route();
  if (!RENDER[page]) page = "overview";
  if (!canSee(state.role, page)) {
    toast(
      `${ROLES[state.role].label}s can't open ${PAGES.find((p) => p.key === page)?.label ?? "that page"}.`,
    );
    page = "overview";
    history.replaceState(null, "", "#/overview");
  }
  const label = PAGES.find((p) => p.key === page)!.label;
  document.title = `${label} · MetricConvene demo`;
  renderShell(page);
  RENDER[page]!(app.querySelector<HTMLElement>("#content")!);
}

let lastPage = "";
window.addEventListener("hashchange", () => {
  render();
  const page = route();
  if (page !== lastPage) {
    // Move focus to the new page's heading so screen readers announce it.
    app.querySelector<HTMLElement>("#content h1")?.focus();
    window.scrollTo(0, 0);
  }
  lastPage = page;
});

render();
lastPage = route();
