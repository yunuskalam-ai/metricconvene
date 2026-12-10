// Takes the README screenshots from the production build: `pnpm build`, then
// `pnpm preview` in one terminal and `pnpm screenshots` in another.
import { chromium } from "@playwright/test";

const BASE = "http://localhost:4173/";
const OUT = "docs/screenshots";

const shots = [
  { name: "landing", path: "", role: null, full: false },
  { name: "landing-full", path: "", role: null, full: true },
  { name: "demo-signin", path: "demo/", role: null, full: false },
  { name: "demo-overview", path: "demo/#/overview", role: "Owner", full: true },
  { name: "demo-recommendations", path: "demo/#/recommendations", role: "Analyst", full: true },
  { name: "demo-creatives", path: "demo/#/creatives", role: "Analyst", full: false },
  { name: "demo-website", path: "demo/#/website", role: "Analyst", full: false },
] as const;

const browser = await chromium.launch();
for (const theme of ["light", "dark"] as const) {
  for (const [label, viewport] of [
    ["1440", { width: 1440, height: 900 }],
    ["375", { width: 375, height: 812 }],
  ] as const) {
    const context = await browser.newContext({
      viewport,
      colorScheme: theme,
      reducedMotion: "reduce",
      deviceScaleFactor: label === "375" ? 2 : 1,
    });
    const page = await context.newPage();
    for (const s of shots) {
      if (s.role) {
        await page.goto(`${BASE}demo/`);
        await page.evaluate(() => sessionStorage.clear());
        await page.goto(`${BASE}demo/`);
        await page.getByRole("button", { name: `Sign in as ${s.role}` }).click();
      }
      await page.goto(`${BASE}${s.path}`);
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `${OUT}/${s.name}-${theme}-${label}.png`, fullPage: s.full });
    }
    await context.close();
  }
}
await browser.close();
console.log("Screenshots saved to", OUT);
