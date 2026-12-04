import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// First vertical slice (F1): G2 sign up → verify email (local Mailpit) → G3 log in →
// O1 profile → O2 privacy → O3 quiz → D1 recommendations, with axe on every screen.
// Needs the local Supabase stack running (`npm run db:start`) with the draft seed loaded.

const MAILPIT = "http://127.0.0.1:54324";
const PASSWORD = "Booked-e2e-pass-1";

function uniqueName(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Full page loads wait until the client code is ready, so clicks hit hydrated forms (WebKit is slower). */
async function gotoReady(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  // Wait until React has attached to the page's form (if any), so handlers are in place.
  await page.waitForFunction(() => {
    const form = document.querySelector("form");
    return !form || Object.keys(form).some((k) => k.startsWith("__react"));
  });
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
}

async function signUp(page: Page, username: string, email: string) {
  await gotoReady(page, "/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByLabel("Username").fill(username);
  await expect(page.getByText("✓ Available")).toBeVisible();
  await page.getByLabel("Display name").fill("E2E Reader");
  await page.getByLabel("I confirm I am 13 or older").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("Check your email to verify your account."),
  ).toBeVisible();
}

/** Reads the confirmation link from the local Mailpit inbox. */
async function verificationLink(email: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const search = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
    ).then((r) => r.json());
    const id = search.messages?.[0]?.ID;
    if (id) {
      const message = await fetch(`${MAILPIT}/api/v1/message/${id}`).then((r) =>
        r.json(),
      );
      const match = /href="([^"]*\/auth\/v1\/verify[^"]*)"/.exec(
        message.HTML ?? "",
      );
      if (match) return match[1].replaceAll("&amp;", "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No verification email for ${email}`);
}

test.describe("first vertical slice", () => {
  test("sign up → verify → log in → onboarding → recommendations", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const username = uniqueName("e2e");
    const email = `${username}@example.test`;

    // G2
    await gotoReady(page, "/signup");
    await expectNoAxeViolations(page);
    await signUp(page, username, email);

    // Verify through the emailed link, which returns to G3 with a confirmation message.
    await gotoReady(page, await verificationLink(email));
    await expect(page).toHaveURL(/\/login\?.*verified=1/);
    await expect(page.getByText("Your email is verified.")).toBeVisible();
    await expectNoAxeViolations(page);

    // G3 → O1 (onboarding not complete yet)
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/onboarding\/profile$/);
    await expect(page.getByLabel("Display name")).toHaveValue("E2E Reader");
    await expectNoAxeViolations(page);
    await page.getByLabel("Bio (optional)").fill("I read on the bus.");
    await page.getByRole("button", { name: "Continue" }).click();

    // O2: Public preselected, required copy visible; choose Private.
    await expect(page).toHaveURL(/\/onboarding\/privacy$/);
    await expect(page.getByRole("radio", { name: /Public/ })).toBeChecked();
    await expect(
      page.getByText("You can change this later in Settings."),
    ).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("radio", { name: /Private/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    // O3: genre is required; the genre question caps at 3.
    await expect(page).toHaveURL(/\/onboarding\/quiz$/);
    await expect(page.getByText("Group 1 of 3")).toBeVisible();
    await expectNoAxeViolations(page);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Choose at least one genre")).toBeVisible();
    await expect(page.getByText("Group 1 of 3")).toBeVisible();

    const genres = page.getByRole("group", {
      name: "Which genres do you enjoy most?",
    });
    for (const label of ["Fantasy", "Science fiction", "Mystery"]) {
      await genres.getByRole("checkbox", { name: label }).check();
    }
    const unchecked = genres.getByRole("checkbox", { checked: false }).first();
    await expect(unchecked).toBeDisabled();
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText("Group 2 of 3")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(
      genres.getByRole("checkbox", { name: "Fantasy" }),
    ).toBeChecked();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click(); // group 2 skipped
    await expect(page.getByText("Group 3 of 3")).toBeVisible();
    await page.getByRole("button", { name: "Submit" }).click();

    // D1
    await expect(page).toHaveURL(/\/discover$/, { timeout: 20_000 });
    await expect(
      page.getByRole("heading", { name: "Recommended for you" }),
    ).toBeVisible();
    const cards = page.getByRole("list").first().getByRole("listitem");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeLessThanOrEqual(10);
    await expect(page.getByText(/Because you like/).first()).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(page.getByRole("button", { name: "Refresh" })).toBeEnabled();

    // Onboarding is complete, so the onboarding screens now send the reader to H1 (Home).
    await gotoReady(page, "/onboarding/profile");
    await expect(page).toHaveURL(/\/home$/);
  });

  test("sign-up errors: 13+ required and username taken", async ({ page }) => {
    test.setTimeout(60_000);
    const username = uniqueName("taken");
    await signUp(page, username, `${username}@example.test`);

    await gotoReady(page, "/signup");
    await page.getByLabel("Email").fill(`${username}_2@example.test`);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByLabel("Display name").fill("Second");
    await page.getByLabel("Username").fill(username);
    await expect(page.getByText("Username taken")).toBeVisible();

    await page.getByLabel("Username").fill(uniqueName("free"));
    await expect(page.getByText("✓ Available")).toBeVisible();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(
      page.getByText("You must be 13 or older to join"),
    ).toBeVisible();
  });

  test("log in shows one generic error", async ({ page }) => {
    await gotoReady(page, "/login");
    await page.getByLabel("Email").fill("nobody@example.test");
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(
      page.getByText("Email or password is incorrect"),
    ).toBeVisible();
  });

  test("guests are sent to log in from app and onboarding pages", async ({
    page,
  }) => {
    await gotoReady(page, "/discover");
    await expect(page).toHaveURL(/\/login$/);
    await gotoReady(page, "/onboarding/quiz");
    await expect(page).toHaveURL(/\/login$/);
  });
});
