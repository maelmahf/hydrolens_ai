/** Real-model smoke check; no network mocks. Requires running production web/API. */
import { chromium } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "../..");
const metadata = JSON.parse(
  await readFile(
    resolve(
      root,
      "datasets/papers/el_mezouary_2024_aquifer_geometry.provenance.json",
    ),
    "utf8",
  ),
);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
try {
  await page.goto("http://127.0.0.1:3000/library");
  await page
    .locator("input[name=file]")
    .setInputFiles(
      resolve(root, "datasets/papers/el_mezouary_2024_aquifer_geometry.pdf"),
    );
  await page.locator("input[name=title]").fill(metadata.title);
  await page.locator("input[name=doi]").fill(metadata.doi);
  await page.locator("input[name=source_url]").fill(metadata.publisher_url);
  await page.locator("input[name=license]").fill(metadata.license);
  await page.locator("input[name=permission]").check();
  const indexed = page.waitForResponse(
    (r) =>
      r.url().includes("/api/documents") && r.request().method() === "POST",
    { timeout: 300000 },
  );
  await page.locator("form button[type=submit]").click();
  const response = await indexed;
  const document = await response.json();
  if (response.status() !== 201 || document.status !== "indexed")
    throw new Error("Real upload failed: " + JSON.stringify(document));
  await page
    .locator(".hl-document")
    .filter({ hasText: metadata.title })
    .waitFor({ timeout: 15000 });
  await page.screenshot({
    path: resolve(root, "docs/screenshots/library-indexed-desktop.png"),
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:3000/assistant");
  await page.locator("select").last().selectOption(document.id);
  const question =
    "Which regression approach does the abstract describe as providing robust holistic mapping?";
  await page.locator("textarea").fill(question);
  const answered = page.waitForResponse(
    (r) =>
      r.url().includes("/api/chat/stream") && r.request().method() === "POST",
    { timeout: 300000 },
  );
  await page.locator("form button[type=submit]").click();
  const answerResponse = await answered;
  const sse = await answerResponse.text();
  if (!answerResponse.ok()) throw new Error("Local inference failed: " + sse);
  const metadataEvent = sse.match(/event: metadata\ndata: (.*)\n/);
  const answerMeta = JSON.parse(metadataEvent[1]);
  if (answerMeta.abstained || !answerMeta.citations?.length)
    throw new Error("Expected supported method answer, received: " + sse);
  const chunks = await (
    await page.request.get(
      `http://127.0.0.1:3000/api/documents/${document.id}/chunks`,
    )
  ).json();
  for (const citation of answerMeta.citations) {
    const chunk = chunks.find((c) => c.id === citation.id);
    if (
      !chunk ||
      chunk.page !== citation.page ||
      !chunk.text.includes(citation.excerpt)
    )
      throw new Error("Citation mismatch");
  }
  await page.locator(".hl-citation").first().waitFor();
  await page.screenshot({path:resolve(root,"docs/screenshots/assistant-answer-desktop.png"),fullPage:true});
  await page.locator(".hl-citation button").first().click();
  await page.getByRole("dialog").waitFor();
  await page.screenshot({
    path: resolve(root, "docs/screenshots/assistant-grounded-desktop.png"),
    fullPage: false,
  });
  const result = {
    document: {
      id: document.id,
      pages: document.pages,
      chunks: document.chunk_count,
    },
    question,
    answer: answerMeta,
    uncaughtPageErrors: errors,
  };
  if (errors.length) throw new Error("Browser errors: " + errors.join("; "));
  await mkdir(resolve(root, ".hydrolens"), { recursive: true });
  await writeFile(
    resolve(root, ".hydrolens/live-browser-result.json"),
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
