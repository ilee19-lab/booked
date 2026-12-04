import { defineConfig, devices } from "@playwright/test";

// End-to-end and accessibility tests (I-12): three browser engines at three widths.
// Widths follow TEST-PLAN §5 until the final breakpoints are decided (UX #2).
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

const viewports = {
  mobile: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
} as const;

const browsers = {
  chromium: devices["Desktop Chrome"],
  firefox: devices["Desktop Firefox"],
  webkit: devices["Desktop Safari"],
} as const;

const projects = Object.entries(browsers).flatMap(([browserName, device]) =>
  Object.entries(viewports).map(([size, viewport]) => ({
    name: `${browserName}-${size}`,
    use: { ...device, viewport },
  })),
);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects,
  // Tests run against a production build, which is closest to what users get.
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
