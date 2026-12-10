# Contributing

Thanks for helping improve the MetricConvene site and demo.

## Workflow

1. Open an issue first for anything larger than a small fix, so the change can be agreed.
2. Branch from `main` (`feat/short-name`, `fix/short-name`, `docs/short-name`).
3. Keep commits small and buildable. Messages follow
   [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`,
   `test:`, `chore:`).
4. Run `pnpm check` and `pnpm test:e2e` before you push.
5. Open a pull request against `main` and fill in the template. CI must pass before review.

## Standards

- **TypeScript strict**, no `any`. Format with Prettier (`pnpm format`).
- **No inline styles or scripts.** The build's Content-Security-Policy refuses them. Style with
  classes; size SVG with attributes.
- **Accessible by default.** Keyboard use, visible focus, AA contrast in both themes, and no
  information by colour alone. New screens get an axe check in `tests/e2e`.
- **Numbers are honest.** Work ratios out from sums; show a missing value as "–", never 0.
- **Every rule gets a test,** including a negative one (the role that must not see a page).
- **Docs move with code.** Update the README, `docs/ARCHITECTURE.md` and `CHANGELOG.md` in the
  same pull request.
- No new runtime dependencies without discussion. The site ships with none.

## Releases

Maintainers bump `version` in `package.json`, move the Unreleased notes in `CHANGELOG.md` under
the new version, and tag `vX.Y.Z` on `main`.
