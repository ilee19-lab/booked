import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// G1 landing: loads for guests and has no serious or critical accessibility issues.
test("landing page loads and passes axe", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Booked.");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Sign up" }).first(),
  ).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});
