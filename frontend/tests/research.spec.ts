import { test, expect } from "@playwright/test";

test("real environmental records, filtering, export and GeoJSON", async ({
  page,
}, testInfo) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  await page.goto("/observatory");
  await expect(
    page.getByRole("heading", {
      name: "A clearer view of groundwater context.",
    }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(31);
  await expect(
    page.getByText("estimated", { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel("From", { exact: true }).fill("2025-01-10");
  await page.getByLabel("Through", { exact: true }).fill("2025-01-12");
  await expect(page.locator("tbody tr")).toHaveCount(3);
  const csvPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV", exact: true }).click();
  const csv = await csvPromise;
  const stream = await csv.createReadStream();
  let content = "";
  for await (const chunk of stream!) content += chunk.toString();
  expect(content).toContain("estimated");
  expect(content.trim().split("\n")).toHaveLength(4);
  const geoPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export GeoJSON" }).click();
  const geo = await geoPromise;
  const geoStream = await geo.createReadStream();
  let json = "";
  for await (const chunk of geoStream!) json += chunk.toString();
  const feature = JSON.parse(json).features[0];
  expect(feature.properties.kind).toBe(
    "climate_query_point_not_monitoring_station",
  );
  expect(feature.geometry.coordinates).toHaveLength(2);
  await expect(
    page
      .getByText(
        "Map marker identifies the climate query point, not a monitoring station. No official aquifer boundary is shown.",
      )
      .first(),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(failures).toEqual([]);
  await page
    .getByRole("button", { name: "Reset filters", exact: true })
    .click();
  await expect(page.locator("tbody tr")).toHaveCount(31);
  await expect(page.locator(".maplibregl-canvas")).toBeVisible();
  await expect(page.locator(".hl-map")).toHaveAttribute(
    "data-map-ready",
    "true",
    { timeout: 15000 },
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath("observatory.png"),
    fullPage: true,
  });
});

test("conceptual simulation uses backend deterministic calculations and comparison", async ({
  page,
}, testInfo) => {
  await page.goto("/simulator");
  await page
    .getByRole("button", { name: "Calculate scenario", exact: true })
    .click();
  await expect(
    page.locator(".hl-stat").filter({ hasText: "Net annual storage balance" }),
  ).toContainText("-20,000");
  await expect(
    page.locator(".hl-stat").filter({ hasText: "Estimated annual recharge" }),
  ).toContainText("30,000");
  await page.getByRole("button", { name: "Save as comparison" }).click();
  await expect(
    page.getByRole("button", { name: "Clear comparison" }),
  ).toBeVisible();
  await page
    .getByLabel("Annual precipitation (mm)", { exact: true })
    .fill("400");
  await page
    .getByRole("button", { name: "Calculate scenario", exact: true })
    .click();
  await expect(
    page.locator(".hl-stat").filter({ hasText: "Net annual storage balance" }),
  ).toContainText("-10,000");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath("simulator.png"),
    fullPage: true,
  });
});

test("CSV import persists explicitly synthetic dataset and can restore NASA source", async ({
  page,
}, testInfo) => {
  await page.goto("/observatory");
  await page
    .getByText("Import environmental CSV", { exact: true })
    .first()
    .click();
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic-climate.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      "date,precipitation_mm,temperature_c\n2026-01-01,5,18\n2026-01-02,7,20\n",
    ),
  });
  await page
    .getByLabel("Document title", { exact: true })
    .fill("Synthetic browser validation dataset");
  await page.getByLabel("Latitude (WGS84)", { exact: true }).fill("-31.63");
  await page.getByLabel("Longitude (WGS84)", { exact: true }).fill("7.98");
  await page
    .getByRole("button", { name: "Import environmental CSV", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Imported 2 records" }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await expect(page.locator("tbody")).toContainText("synthetic");
  await expect(page.locator(".hl-map-caption")).toContainText(
    "31.6300° S, 7.9800° E",
  );
  await page.locator(".maplibregl-marker").click();
  await expect(page.locator(".maplibregl-popup-content")).toContainText(
    "Dataset query point",
  );
  await expect(page.locator(".maplibregl-popup-content")).not.toContainText(
    "NASA POWER",
  );
  await page.screenshot({
    path: testInfo.outputPath("synthetic-import-map.png"),
    fullPage: true,
  });
  await page
    .getByRole("combobox", { name: "Dataset", exact: true })
    .selectOption("");
  await expect(page.locator("tbody tr")).toHaveCount(31);
});

test("research navigation, local configuration and Arabic RTL are functional", async ({
  page,
}, testInfo) => {
  await page.goto("/infrastructure");
  await expect(
    page.getByRole("heading", { name: "Understand the local runtime." }),
  ).toBeVisible();
  await expect(
    page.getByText("Hardware reported by backend", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator(".research")).toHaveClass(/research-dark/);
  await page.getByLabel("Language", { exact: true }).selectOption("ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { name: "افهم بيئة التشغيل المحلية." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("research-arabic-dark.png"),
    fullPage: true,
  });
  await page.getByRole("combobox").selectOption("en");
  await page
    .getByRole("link", { name: "Scientific library", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Build a traceable research collection.",
    }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("library.png"),
    fullPage: true,
  });
});

test("actual empty-library assistant abstains through buffered SSE and restores session history", async ({
  page,
}, testInfo) => {
  await page.goto("/assistant");
  await page
    .getByLabel("Research question", { exact: true })
    .fill("What is the measured aquifer recharge?");
  await page
    .getByRole("button", { name: "Ask local assistant", exact: true })
    .click();
  await expect(
    page.getByText("Abstained · insufficient evidence", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "No indexed documents are available. Upload a permitted PDF or TXT first.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByText("No supporting passages returned.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("No answer generation performed", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText(
      "No indexed documents are available. Upload a permitted PDF or TXT first.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: testInfo.outputPath("assistant-empty-library.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Clear view", exact: true }).click();
  await expect(
    page.getByText(
      "No indexed documents are available. Upload a permitted PDF or TXT first.",
      { exact: true },
    ),
  ).not.toBeVisible();
  const saved = await page.request.get("/api/conversations");
  expect(saved.ok()).toBe(true);
  expect(
    (await saved.json()).some(
      (turn: { question: string }) =>
        turn.question === "What is the measured aquifer recharge?",
    ),
  ).toBe(true);
});

test("synthetic UI contract fixture opens the exact cited page and supports keyboard dismissal", async ({
  page,
}) => {
  // This is a UI contract test with an explicitly synthetic source, not an inference-quality measurement.
  const id = "11111111-1111-4111-8111-111111111111";
  const doc = {
    id,
    title: "Synthetic browser citation fixture",
    filename: "synthetic-test.txt",
    status: "indexed",
    pages: 2,
    chunk_count: 1,
  };
  const citation = {
    id: "chunk-test",
    document_id: id,
    title: doc.title,
    page: 2,
    excerpt:
      "Synthetic fixture recharge is 30 cubic metres. No field observation is asserted.",
  };
  await page.route("**/api/documents", (route) =>
    route.fulfill({ json: [doc] }),
  );
  await page.route(`**/api/documents/${id}/chunks`, (route) =>
    route.fulfill({
      json: [
        { id: "chunk-test", document_id: id, page: 2, text: citation.excerpt },
      ],
    }),
  );
  await page.route("**/api/chat/stream", (route) =>
    route.fulfill({
      contentType: "text/event-stream",
      body: `event: metadata\ndata: ${JSON.stringify({ abstained: false, citations: [citation], model: "synthetic-ui-fixture-no-inference", latency_ms: 1 })}\n\nevent: text\ndata: ${JSON.stringify({ text: "The synthetic fixture reports 30 cubic metres [1]." })}\n\nevent: done\ndata: {}\n\n`,
    }),
  );
  await page.goto("/assistant");
  await page
    .getByLabel("Research question", { exact: true })
    .fill("What does the synthetic fixture report?");
  await page
    .getByRole("button", { name: "Ask local assistant", exact: true })
    .click();
  await expect(
    page.getByText("The synthetic fixture reports 30 cubic metres [1].", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Open supporting passage", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.locator('.hl-passage[aria-current="true"]'),
  ).toBeFocused();
  await expect(
    dialog.getByRole("heading", { name: "Page 2", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByText(citation.excerpt, { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});
