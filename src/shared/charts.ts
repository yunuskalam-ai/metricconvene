// Small SVG charts. Colours come from CSS classes, never style attributes, so the strict
// Content-Security-Policy (no inline styles) holds.

import { esc } from "./format.ts";

export interface Series {
  label: string;
  values: (number | null)[];
  format: (v: number | null) => string;
}

export interface ComboSpec {
  title: string;
  labels: string[];
  bars: Series;
  line: Series;
}

const W = 640;
const H = 240;
const PAD = { top: 16, right: 48, bottom: 28, left: 56 };

function max(values: (number | null)[]) {
  return Math.max(1, ...values.map((v) => v ?? 0));
}

function niceMax(v: number) {
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
}

/** Bars (left axis) with a line (right axis); hover or focus shows each day's figures. */
export function mountCombo(host: HTMLElement, spec: ComboSpec) {
  const n = spec.labels.length;
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const bMax = niceMax(max(spec.bars.values));
  const lMax = niceMax(max(spec.line.values));
  const step = iw / n;
  const bw = Math.max(2, step * 0.62);
  const x = (i: number) => PAD.left + step * i + step / 2;
  const yb = (v: number) => PAD.top + ih - (v / bMax) * ih;
  const yl = (v: number) => PAD.top + ih - (v / lMax) * ih;

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = PAD.top + ih - f * ih;
      return `<line class="ch-grid" x1="${PAD.left}" x2="${W - PAD.right}" y1="${y}" y2="${y}"/>
        <text class="ch-axis" x="${PAD.left - 8}" y="${y + 4}" text-anchor="end">${esc(spec.bars.format(bMax * f))}</text>
        <text class="ch-axis" x="${W - PAD.right + 8}" y="${y + 4}">${esc(spec.line.format(lMax * f))}</text>`;
    })
    .join("");
  const bars = spec.bars.values
    .map((v, i) =>
      v === null
        ? ""
        : `<rect class="ch-bar" x="${x(i) - bw / 2}" y="${yb(v)}" width="${bw}" height="${PAD.top + ih - yb(v)}" rx="2"/>`,
    )
    .join("");
  const points = spec.line.values
    .map((v, i) => (v === null ? null : `${x(i)},${yl(v)}`))
    .filter(Boolean)
    .join(" ");
  const every = Math.ceil(n / 6);
  const ticks = spec.labels
    .map((l, i) =>
      i % every === 0 || i === n - 1
        ? `<text class="ch-axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`
        : "",
    )
    .join("");
  const hits = spec.labels
    .map(
      (_, i) =>
        `<rect class="ch-hit" data-i="${i}" x="${PAD.left + step * i}" y="${PAD.top}" width="${step}" height="${ih}"/>`,
    )
    .join("");

  host.classList.add("chart");
  host.innerHTML = `
    <div class="chart-legend" aria-hidden="true">
      <span><i class="key key-bar"></i>${esc(spec.bars.label)}</span>
      <span><i class="key key-line"></i>${esc(spec.line.label)}</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.title)}" preserveAspectRatio="none">
      ${grid}${bars}
      <polyline class="ch-line" points="${points}"/>
      <line class="ch-cursor" x1="0" x2="0" y1="${PAD.top}" y2="${PAD.top + ih}" visibility="hidden"/>
      ${ticks}${hits}
    </svg>
    <div class="chart-tip" role="status" aria-live="polite" hidden></div>
    <table class="sr-only"><caption>${esc(spec.title)}</caption>
      <thead><tr><th scope="col">Day</th><th scope="col">${esc(spec.bars.label)}</th><th scope="col">${esc(spec.line.label)}</th></tr></thead>
      <tbody>${spec.labels
        .map(
          (l, i) =>
            `<tr><th scope="row">${esc(l)}</th><td>${esc(spec.bars.format(spec.bars.values[i] ?? null))}</td><td>${esc(spec.line.format(spec.line.values[i] ?? null))}</td></tr>`,
        )
        .join("")}</tbody>
    </table>`;

  const svg = host.querySelector("svg")!;
  const tip = host.querySelector<HTMLElement>(".chart-tip")!;
  const cursor = svg.querySelector<SVGLineElement>(".ch-cursor")!;
  const show = (i: number) => {
    cursor.setAttribute("x1", String(x(i)));
    cursor.setAttribute("x2", String(x(i)));
    cursor.setAttribute("visibility", "visible");
    tip.hidden = false;
    tip.innerHTML = `<strong>${esc(spec.labels[i]!)}</strong>
      <span>${esc(spec.bars.label)}: ${esc(spec.bars.format(spec.bars.values[i] ?? null))}</span>
      <span>${esc(spec.line.label)}: ${esc(spec.line.format(spec.line.values[i] ?? null))}</span>`;
    tip.classList.toggle("tip-left", i > n / 2);
  };
  const hide = () => {
    cursor.setAttribute("visibility", "hidden");
    tip.hidden = true;
  };
  svg.addEventListener("pointermove", (e) => {
    const t = e.target as Element;
    if (t.classList.contains("ch-hit")) show(Number(t.getAttribute("data-i")));
  });
  svg.addEventListener("pointerleave", hide);
  // Keyboard: arrow keys walk the days.
  svg.setAttribute("tabindex", "0");
  let at = n - 1;
  svg.addEventListener("focus", () => show(at));
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      at = Math.min(n - 1, Math.max(0, at + (e.key === "ArrowRight" ? 1 : -1)));
      show(at);
      e.preventDefault();
    }
  });
}

/** A tiny trend line for a figure card; decorative, the figure itself is in the text. */
export function sparkline(values: number[], cls = "spark"): string {
  if (values.length < 2) return "";
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${28 - ((v - lo) / span) * 24}`)
    .join(" ");
  return `<svg class="${cls}" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}

/** Horizontal bars: labels and values stay text; the bar is a decorative SVG sized by attribute. */
export function barList(
  items: { label: string; value: number; note?: string }[],
  format: (v: number) => string,
): string {
  const top = Math.max(1, ...items.map((i) => i.value));
  return `<ul class="barlist">${items
    .map(
      (i) => `<li>
        <span class="barlist-label">${esc(i.label)}</span>
        <svg class="barlist-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="track" width="100" height="8" rx="4"/><rect width="${Math.max(1, (i.value / top) * 100)}" height="8" rx="4"/></svg>
        <span class="barlist-value">${esc(format(i.value))}${i.note ? ` <small>${esc(i.note)}</small>` : ""}</span>
      </li>`,
    )
    .join("")}</ul>`;
}
