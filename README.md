# MetricConvene

[![CI](https://github.com/yunuskalam-ai/metricconvene/actions/workflows/ci.yml/badge.svg)](https://github.com/yunuskalam-ai/metricconvene/actions/workflows/ci.yml)
[![Deploy](https://github.com/yunuskalam-ai/metricconvene/actions/workflows/deploy.yml/badge.svg)](https://github.com/yunuskalam-ai/metricconvene/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A526-339933.svg)](.nvmrc)

**Every ad platform, one honest picture.** This repository holds the product site and the
interactive browser demo for MetricConvene, a marketing analytics platform that brings Meta Ads,
Google Ads, Google Analytics 4 and a CRM into one model.

**Live site:** https://yunuskalam-ai.github.io/metricconvene/ ·
**Demo:** https://yunuskalam-ai.github.io/metricconvene/demo/

![The MetricConvene product page](docs/screenshots/landing-light-1440.png)

## What's here

| Part             | What it does                                                                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Product page** | What MetricConvene is, the platforms it connects, a tour of each module on live sample data, how it works, a budget simulator, roles, security and FAQ.                                                                     |
| **Demo**         | A browser-only version of the product's main pages. Sign in as an owner, analyst or viewer: Overview with filters, sorting and a campaign drawer, Recommendations, Experiments, Creatives, Audiences, Website and Settings. |

The demo runs entirely in the browser on generated sample data. Nothing is sent anywhere and
nothing is saved. The product itself (data connectors, worker, database, local AI) is not in
this repository.

![The demo overview in dark mode](docs/screenshots/demo-overview-dark-1440.png)

| Recommendations with evidence and source                                             | Demo sign-in on a phone                                               |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| ![Recommendations in the demo](docs/screenshots/demo-recommendations-light-1440.png) | ![Demo sign-in at 375 px](docs/screenshots/demo-signin-light-375.png) |

The product page in dark mode: [landing-dark-1440.png](docs/screenshots/landing-dark-1440.png).

## Getting started

Requirements: Node.js 26 or later and pnpm 12 (`corepack enable` picks the version from
`package.json`).

```bash
pnpm install
pnpm dev            # http://localhost:5173, with hot reload
```

| Command            | What it runs                                                                    |
| ------------------ | ------------------------------------------------------------------------------- |
| `pnpm check`       | Formatting, type check, unit tests and the production build: what CI runs first |
| `pnpm test`        | Unit tests (Vitest)                                                             |
| `pnpm build`       | Type check, then the static build into `dist/`                                  |
| `pnpm preview`     | Serves `dist/` at http://localhost:4173                                         |
| `pnpm test:e2e`    | Browser tests against the build (Playwright): flows, roles, accessibility, CSP  |
| `pnpm screenshots` | README screenshots from the build (needs `pnpm preview` running)                |
| `pnpm format`      | Prettier                                                                        |

The first browser test run needs `pnpm exec playwright install chromium`.

## Project structure

```
index.html              Product page
demo/index.html         Demo entry
public/                 Copied as is: favicon, theme script that runs before first paint
src/shared/             Sample data, formatting, charts and views used by both pages
src/landing/            Product page behaviour: hero preview, tour, steps, simulator, roles
src/demo/               Demo app: sign-in, shell, hash routing, pages, roles
src/styles/             Design tokens (light and dark) and page styles
tests/unit/             Vitest: data rules, formatting, simulator, roles
tests/e2e/              Playwright: both pages on desktop and mobile
docs/                   Architecture notes and screenshots
```

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quality

- **Accessibility:** every page and demo screen is scanned with axe (WCAG 2.2 AA) in light and
  dark themes on desktop and mobile; keyboard use throughout (tabs, chart, drawer, menus); text
  never relies on colour alone.
- **Security:** the build ships a strict Content-Security-Policy (no inline scripts or styles, no
  third-party origins); no cookies, analytics or external fonts.
- **Correctness:** ratios are always worked out from sums, a missing value is never shown as
  zero, and sample figures are seeded so a day's numbers never change between windows.
- **CI:** every push and pull request runs formatting, type check, unit tests, build and the
  browser tests; `main` deploys to GitHub Pages.

## Deployment

Pushing to `main` runs [`deploy.yml`](.github/workflows/deploy.yml), which builds the site and
publishes `dist/` to GitHub Pages. The build uses relative paths, so it also works on any static
host or a custom domain without changes.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security issues as described in
[SECURITY.md](SECURITY.md).

## Licence

The code in this repository is under the [MIT licence](LICENSE). The MetricConvene product is
separate and is not covered by it.

Meta, Google Ads, Google Analytics, Search Console, Salesforce and HubSpot are trademarks of their
owners. MetricConvene is not affiliated with or endorsed by them. All figures in the demo are
sample data.
