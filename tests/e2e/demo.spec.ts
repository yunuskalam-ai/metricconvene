import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, watchErrors } from "./helpers.ts";

async function signIn(page: Page, role: "Owner" | "Analyst" | "Viewer") {
  await page.goto("./demo/");
  await page.getByRole("button", { name: `Sign in as ${role}` }).click();
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
}

async function openPage(page: Page, name: string, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

test("the sign-in screen is accessible", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./demo/");
  await expectAccessible(page);
  await expectNoSideScroll(page);
  expect(errors).toEqual([]);
});

test("an owner sees every page, each accessible with no errors", async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await signIn(page, "Owner");
  for (const name of [
    "Overview",
    "Recommendations",
    "Experiments",
    "Creatives",
    "Audiences",
    "Website",
    "Settings",
  ]) {
    if (name !== "Overview") await openPage(page, name, isMobile);
    await expectAccessible(page);
    await expectNoSideScroll(page);
  }
  expect(errors).toEqual([]);
});

test("a viewer has no Settings and is turned away from its address", async ({ page }) => {
  await signIn(page, "Viewer");
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await page.goto("./demo/#/settings");
  await expect(
    page.getByRole("status").filter({ hasText: "Viewers can't open Settings" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
});

test("a viewer reads recommendations but cannot change them", async ({ page, isMobile }) => {
  await signIn(page, "Viewer");
  await openPage(page, "Recommendations", isMobile);
  await expect(
    page.getByText("Viewers can read recommendations but not change them.").first(),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as done" })).toHaveCount(0);
});

test("an analyst marks a recommendation done and filters by action", async ({ page, isMobile }) => {
  await signIn(page, "Analyst");
  await openPage(page, "Recommendations", isMobile);
  const first = page.locator("article.rec").first();
  await first.getByRole("button", { name: "Mark as done" }).click();
  await expect(page.locator("article.rec").first().getByText("Measuring")).toBeVisible();
  await page.getByRole("button", { name: "Scale", exact: true }).click();
  const shown = page.locator("article.rec");
  await expect(shown.first()).toBeVisible();
  for (const chip of await shown.locator(".rec-head .chip").first().allTextContents())
    expect(chip).toBe("Scale");
});

test("the overview filters, sorts and opens a campaign", async ({ page }) => {
  await signIn(page, "Analyst");
  const spend = page.locator(".kpi .value").first();
  const all = await spend.textContent();
  await page.getByRole("button", { name: "Google Ads", exact: true }).click();
  await expect(spend).not.toHaveText(all!);
  await expect(page.getByRole("table").first()).not.toContainText("Meta Ads");

  await page.getByRole("button", { name: "Cost per lead" }).click();
  await expect(page.locator('th[aria-sort="descending"]')).toContainText("Cost per lead");

  const name = page.locator("[data-campaign]").first();
  const title = await name.textContent();
  await name.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(title!);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(name).toBeFocused();
});

test("the chart shows each day from the keyboard", async ({ page }) => {
  await signIn(page, "Analyst");
  await page.locator("#ov-chart svg").focus();
  const tip = page.locator("#ov-chart .chart-tip");
  await expect(tip).toBeVisible();
  const last = await tip.textContent();
  await page.keyboard.press("ArrowLeft");
  await expect(tip).not.toHaveText(last!);
});

test("switching role returns to the sign-in", async ({ page, isMobile }) => {
  await signIn(page, "Owner");
  if (isMobile) await page.setViewportSize({ width: 1024, height: 900 });
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Switch role" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to the demo" })).toBeVisible();
});
