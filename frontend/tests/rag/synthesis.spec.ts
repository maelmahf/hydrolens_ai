import { test, expect } from "@playwright/test";
import path from "node:path";

test.skip(process.env.RAG_LIVE !== "1", "Opt in with RAG_LIVE=1; this calls the actual local model.");
const question = "What machine learning and deep learning techniques were used to map the Al-Haouz-Mejjate aquifer geometry, and what were their results?";

test("real local synthesis, unique page citations and passage viewer", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/assistant");
  await expect(page.getByRole("combobox", { name: "Document scope", exact: true })).toContainText("Contribution to advancing");
  const paper = await page.getByRole("combobox", { name: "Document scope", exact: true }).locator("option").allTextContents();
  const title = paper.find((p) => p.includes("Contribution to advancing"));
  expect(title).toBeTruthy();
  await page.getByRole("combobox", { name: "Document scope", exact: true }).selectOption({ label: title! });
  await page.getByLabel("Research question", { exact: true }).fill(question);
  const responsePromise = page.waitForResponse((r) => r.url().endsWith("/api/chat/stream") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Ask local assistant", exact: true }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  await expect(page.getByText("Generated scientific answer · verify citations", { exact: true })).toBeVisible({ timeout: 100000 });
  const answer = page.locator(".hl-answer-text").first();
  await expect(answer).toContainText("61.15");
  await expect(answer).toContainText("0.89");
  await expect(answer).toContainText("72");
  await expect(answer).toContainText("Bivariate");
  await expect(answer).not.toContainText("Received:");
  const buttons = page.getByRole("button", { name: "Open supporting passage", exact: true });
  expect(await buttons.count()).toBe(4);
  await buttons.nth(1).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("61.15");
  await page.screenshot({ path: path.resolve(path.dirname(info.config.configFile!), "../docs/evaluation/rag-fix", `${info.project.name}-citation.png`), fullPage: true });
  await page.getByRole("button", { name: "Close passages", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: path.resolve(path.dirname(info.config.configFile!), "../docs/evaluation/rag-fix", `${info.project.name}-answer.png`), fullPage: true });
  expect(errors).toEqual([]);
});
