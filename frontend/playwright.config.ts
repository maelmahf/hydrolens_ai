import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
  ],
  webServer: [
    {
      command:
        "python3 frontend/scripts/prepare_e2e.py && python3 -m alembic -c backend/alembic.ini upgrade head && python3 -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000",
      env: {
        DATA_DIR: ".hydrolens/e2e",
        DATABASE_URL: "sqlite+aiosqlite:///.hydrolens/e2e/hydrolens.db",
        API_TOKEN: "",
      },
      cwd: "..",
      url: "http://127.0.0.1:8000/health",
    },
    {
      command: "npm run dev",
      url: "http://127.0.0.1:3000",
      timeout: 120000,
    },
  ],
});
