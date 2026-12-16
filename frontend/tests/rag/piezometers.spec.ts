import { test, expect } from "@playwright/test";
import path from "node:path";

test.skip(process.env.RAG_LIVE !== "1", "Opt in to real local inference with the indexed Sustainability paper.");

test("piezometer screenshot questions answer from all indexed documents", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/assistant");
  const scope = page.getByRole("combobox", { name: "Document scope", exact: true });
  await expect(scope).toContainText("Groundwater Vulnerability");
  await scope.selectOption("");
  await page.getByRole("button", { name: "Switch color theme" }).click();
  const questions = [
    "How many piezometers were selected for the study in the Haouz region?",
    "Which piezometer experienced the highest annual groundwater level decline between 2006 and 2014, and what was its decline rate?",
  ];
  for (const [index, question] of questions.entries()) {
    await page.getByRole("textbox", { name: "Research question", exact: true }).fill(question);
    await page.getByRole("button", { name: "Ask local assistant", exact: true }).click();
    const answer = page.locator(".hl-answer-text").nth(index);
    await expect(answer).toBeVisible({ timeout: 100000 });
    if (index === 0) await expect(answer).toContainText(/six|6/i);
    else {
      await expect(answer).toContainText("P03");
      await expect(answer).toContainText("2.7");
    }
  }
  await expect(page.getByText("Generated scientific answer · verify citations", { exact: true })).toHaveCount(2);
  const sourceButtons = page.getByRole("button", { name: "Open supporting passage", exact: true });
  await expect(sourceButtons).toHaveCount(2);
  await sourceButtons.last().click();
  await expect(page.getByRole("dialog")).toContainText("2.7 m/year");
  await page.getByRole("button", { name: "Close passages", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: path.resolve(path.dirname(info.config.configFile!), "../docs/evaluation/piezometer-fix", `${info.project.name}.png`), fullPage: true });
  expect(errors).toEqual([]);
});
