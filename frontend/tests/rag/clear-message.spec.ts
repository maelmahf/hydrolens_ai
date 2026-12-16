import { test, expect } from "@playwright/test";

test("clear a sent message and persist removal", async ({ page }) => {
  await page.goto("/assistant");
  await page.evaluate(() => sessionStorage.setItem("hydrolens-conversation", JSON.stringify(
    ["First question", "Second question"].map(question => ({ question, response: {
      answer: `Reply to ${question}`, abstained: true, citations: [], model: "test", latency_ms: 0,
    }}))
  )));
  await page.reload();
  await page.getByRole("button", { name: "Clear message: First question", exact: true }).click();
  await expect(page.locator(".hl-turn")).toHaveCount(1);
  await expect(page.locator(".hl-turn")).toContainText("Second question");
  await page.reload();
  await expect(page.locator(".hl-turn")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear message: Second question", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".hl-turn")).toHaveCount(0);
  await expect(page.locator(".hl-chat-empty")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
