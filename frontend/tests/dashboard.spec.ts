import { test, expect } from "@playwright/test";

test("filter, reset and export real API results", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Water, in perspective." }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await expect(
    page.getByText("Synthetic data. Real transparency."),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Basin", exact: true })
    .selectOption("Demo basin North");
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(
    page
      .locator(".metric")
      .filter({ hasText: "Mean nitrate" })
      .locator(".metric-value"),
  ).toHaveText("5.00");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("synthetic");
  const stream = await download.createReadStream();
  let contents = "";
  for await (const chunk of stream!) contents += chunk.toString();
  expect(contents.trim().split("\n")).toHaveLength(5);
  expect(contents).toContain("provenance");
  expect(contents).not.toContain("Demo basin South");
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("empty and invalid date ranges", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("From", { exact: true }).fill("2027-01-01");
  await expect(
    page.getByRole("heading", { name: "No observations match these filters" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  await page.getByLabel("Through", { exact: true }).fill("2026-01-01");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Start date must be on or before end date",
  );
});

test("service failure can be retried and keyboard navigation works", async ({
  page,
}) => {
  await page.route("**/api/observations?**", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("service unavailable");
  await page.unroute("**/api/observations?**");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await page.keyboard.press("ControlOrMeta+Home");
  await page.getByRole("combobox", { name: "Basin", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("From", { exact: true })).toBeFocused();
});

test("capture rendered dashboard", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator("tbody tr")).toHaveCount(8);
  expect(errors).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("dashboard.png"),
    fullPage: true,
  });
});
