import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, watchErrors } from "./helpers.ts";

test("the product page loads with no errors, is accessible and fits the screen", async ({
  page,
}) => {
  const errors = watchErrors(page);
  // Reduced motion shows every section at once, so the scan reads finished colours.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every ad platform.");
  await expect(page.locator("#hero-kpis dd").first()).not.toBeEmpty();
  await expectAccessible(page);
  await expectNoSideScroll(page);
  expect(errors).toEqual([]);
});

test("the built page carries a strict Content-Security-Policy", async ({ page }) => {
  await page.goto("./");
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("style-src 'self'");
  expect(csp).not.toContain("unsafe-inline");
});

test("the hero preview switches platform", async ({ page }) => {
  await page.goto("./");
  const spend = page.locator("#hero-kpis dd .v").first();
  await expect(spend).not.toHaveText("");
  await page.getByRole("button", { name: "Meta", exact: true }).click();
  await expect(page.getByRole("button", { name: "Meta", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const all = await page.evaluate(() =>
    document.querySelector("#hero-kpis .v")!.getAttribute("data-v"),
  );
  await page.getByRole("button", { name: "All", exact: true }).click();
  const back = await page.evaluate(() =>
    document.querySelector("#hero-kpis .v")!.getAttribute("data-v"),
  );
  expect(Number(back)).toBeGreaterThan(Number(all));
});

test("product tabs work with the keyboard", async ({ page }) => {
  await page.goto("./#product");
  const first = page.getByRole("tab", { name: "Dashboards" });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  const recs = page.getByRole("tab", { name: "Recommendations" });
  await expect(recs).toBeFocused();
  await expect(recs).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#panel-recs")).toBeVisible();
  await expect(page.locator("#tour-recs .rec").first()).toContainText("Source: Playbook");
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Experiments" })).toBeFocused();
  await expect(page.locator("#panel-recs")).toBeHidden();
});

test("the simulator finds the best split", async ({ page }) => {
  await page.goto("./#simulate");
  const slider = page.locator("#sim-share");
  await slider.fill("0");
  await expect(page.locator("#sim-out")).toContainText("would add about");
  await page.getByRole("button", { name: "Find the best split" }).click();
  await expect(page.locator("#sim-out")).toContainText("This is the best split");
});

test("the theme choice is kept across pages", async ({ page }) => {
  await page.goto("./");
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.locator("[data-theme-toggle]").click();
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  expect(after).not.toBe(before);
  await page.goto("./demo/");
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe(after);
});

test("Try the demo opens the demo sign-in", async ({ page, isMobile }) => {
  await page.goto("./");
  if (isMobile) {
    await page.getByRole("link", { name: "Try the interactive demo" }).click();
  } else {
    await page.getByRole("banner").getByRole("link", { name: "Try the demo" }).click();
  }
  await expect(page.getByRole("heading", { name: "Sign in to the demo" })).toBeVisible();
});

test("the mobile menu opens and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("./");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
});
