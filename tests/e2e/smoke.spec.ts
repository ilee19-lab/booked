import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// FND-1 smoke test: proves Playwright and axe are wired up. Real flows (F1–F4, F8) come in OPS-1.
test("placeholder page loads and has no serious or critical accessibility issues", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Booked.");
  await expect(
    page.getByRole("heading", { level: 1, name: "Booked." }),
  ).toBeVisible();

  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
});
