# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-10

### Added

- Product page: hero with a live sample-data preview, platforms, a tabbed tour of six modules,
  how it works, budget simulator, roles, security and FAQ.
- Browser demo with owner, analyst and viewer sign-in: Overview (period and platform filters,
  sortable campaign table, campaign drawer, budget pacing), Recommendations (filter, accept, done,
  dismiss), Experiments, Creatives (sort and health filter), Audiences (age and gender heatmap),
  Website (channels, site health, findings) and Settings for owners.
- Light and dark themes, kept across pages; layouts from 375 px up.
- Strict Content-Security-Policy in the build.
- Unit tests (Vitest) and browser tests (Playwright with axe) on desktop and mobile.
- CI on every push and pull request; deployment to GitHub Pages from `main`.

[1.0.0]: https://github.com/yunuskalam-ai/metricconvene/releases/tag/v1.0.0
