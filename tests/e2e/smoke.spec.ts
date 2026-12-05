import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// G1 landing: loads for guests and has no serious or critical accessibility issues.
test("landing page loads and passes axe", async ({ page }) => {
  // The example covers are fetched by the app server; a guest's browser must never contact Open Library.
  const openLibraryRequests: string[] = [];
  page.on("request", (req) => {
    if (/openlibrary\.org|archive\.org/.test(new URL(req.url()).hostname))
      openLibraryRequests.push(req.url());
  });

  await page.goto("/");

  await expect(page).toHaveTitle("Booked.");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Sign up" }).first(),
  ).toBeVisible();

  // Four example covers, decorative, served by the app's own image endpoint (markup only, so the test does
  // not depend on Open Library being reachable).
  const covers = page.getByTestId("book-cover");
  await expect(covers).toHaveCount(4);
  for (const cover of await covers.all()) {
    await expect(cover).toHaveAttribute("alt", "");
    const url = new URL((await cover.getAttribute("src"))!, page.url());
    expect(url.origin).toBe(new URL(page.url()).origin);
    expect(url.pathname).toBe("/_next/image");
    expect(url.searchParams.get("url")).toMatch(
      /^https:\/\/covers\.openlibrary\.org\/b\/id\/[1-9]\d*-L\.jpg$/,
    );
  }

  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (violation) =>
      violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  expect(openLibraryRequests, "browser contacted Open Library").toEqual([]);
});
