# Architecture

A static, multi-page site built with Vite and TypeScript. No framework and no runtime
dependencies: two HTML entry points, plain modules, and CSS with design tokens.

## Pages

| Entry             | Script                | Purpose                                                     |
| ----------------- | --------------------- | ----------------------------------------------------------- |
| `index.html`      | `src/landing/main.ts` | Product page. Markup is static HTML; scripts add behaviour. |
| `demo/index.html` | `src/demo/main.ts`    | Demo app, rendered from TypeScript into `#app`.             |

The demo routes with the URL hash (`#/overview`, `#/recommendations` …), so it works on any static
host without server rewrites. The chosen role lives in `sessionStorage`; demo changes (statuses,
targets) live in memory and are gone on reload, by design.

## Shared modules (`src/shared`)

- **`data.ts`**: the sample data. Campaigns are defined once; each campaign-day row is generated
  from a seed of the campaign and the date, so a day's figures are identical whatever window asks
  for them. Totals are summed first and ratios worked out from the sums (cost per lead =
  spend ÷ leads), with `null` when there is nothing under a ratio. Recommendations come from the
  same rules as the product's playbook (L1, L2, W1, C2) applied to the last 14 days.
- **`format.ts`**: money, counts, percentages and dates (UTC), plus HTML escaping for every value
  placed in a template string.
- **`charts.ts`**: SVG bar-and-line chart with hover and keyboard tooltips and a hidden data table
  for screen readers; sparklines; horizontal bar lists.
- **`views.ts`**: HTML pieces used by both the product tour and the demo (recommendations,
  creative tiles, heatmap, audit scores, experiments).
- **`simulator.ts`**: diminishing-returns budget curves for the simulator.
- **`theme.ts`** and `public/theme-init.js`: light and dark themes. The blocking script sets the
  theme before first paint; the toggle saves the choice in `localStorage`.

## Security

GitHub Pages sends no security headers, so the build adds a `Content-Security-Policy` meta tag
(`vite.config.ts`): scripts and styles from the site's own origin only, no inline code, images
from the site or `data:` URLs. Code therefore never sets `style` attributes; charts are sized with
SVG attributes and coloured with CSS classes. A browser test checks the policy is in the build and
fails on any console error, which includes CSP violations.

## Tests

- `tests/unit` (Vitest): data rules (ratios from sums, missing never zero, rule thresholds,
  ordering), formatting, simulator and role access.
- `tests/e2e` (Playwright, desktop 1440 px and Pixel 7): both pages load without errors, axe finds
  no WCAG 2.2 AA violation in light or dark, no sideways scroll, keyboard flows, role rules
  (viewers see no Settings and are turned away from its address), and the demo's main actions.

## Deployment

`.github/workflows/deploy.yml` builds on every push to `main` and publishes `dist/` with GitHub's
Pages actions. `ci.yml` runs the full check and the browser tests on pushes and pull requests.
