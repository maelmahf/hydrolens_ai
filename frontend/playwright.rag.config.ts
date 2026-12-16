import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
/** Explicit opt-in real local inference; requires running native app and indexed paper. */
export default defineConfig({
  testDir: "./tests/rag",
  testMatch: ["synthesis.spec.ts", "piezometers.spec.ts"],
  workers: 1,
  timeout: 120000,
  reporter: [["list"], ["json", { outputFile: path.resolve(__dirname, "../docs/evaluation/rag-fix/browser.json") }]],
  use: { baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
  ],
});
