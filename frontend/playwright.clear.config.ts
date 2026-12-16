import { defineConfig, devices } from "@playwright/test";
export default defineConfig({ testDir: "./tests/rag", testMatch: "clear-message.spec.ts", use: { baseURL: "http://127.0.0.1:3010" }, projects: [{name:"desktop",use:devices["Desktop Chrome"]},{name:"mobile",use:{...devices["iPhone 13"],defaultBrowserType:"chromium"}}] });
