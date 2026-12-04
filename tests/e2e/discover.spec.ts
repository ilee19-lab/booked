import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  bookIdByTitle,
  completeOnboarding,
  createReader,
  PASSWORD,
  type Reader,
} from "./support/readers";

// F2 Discover and save (DISC-2–5): D1 browse → D2 (rating summary, reviews) → Save → confirmation →
// back to D1 at the same page and scroll position, with axe on D1 and D2.
// The save is proven by a reload of D2 and by the P1 read-back (PROF-1).
//
// Review data is created through the normal API: each reader signs in and posts their own review
// under RLS. Local Auth allows 30 sign-ups/sign-ins per 5 minutes per IP, so this test uses 7 and runs
// on the desktop projects only, each with its own book so parallel engines never share ratings.
// Its reviews are deleted afterwards, so every run starts from a book with no ratings.

const BOOK_FOR_PROJECT: Record<string, string> = {
  "chromium-desktop": "Rebecca",
  "webkit-desktop": "Wolf Hall", // last title A–Z: on page 2, so paging and Back are exercised
  "firefox-desktop": "Outlander",
};
const OTHER_BOOK = "Frankenstein"; // used for the I-2 "already on a shelf" case

async function gotoReady(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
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

async function postReview(
  reader: Reader,
  bookId: string,
  rating: number,
  body: string | null,
) {
  const { error } = await reader.client
    .from("posts")
    .insert({ book_id: bookId, post_type: "review", rating, body });
  if (error) throw error;
}

test.describe("F2 discover and save", () => {
  test("browse → book detail with reviews → save → back", async ({
    page,
  }, testInfo) => {
    const title = BOOK_FOR_PROJECT[testInfo.project.name];
    test.skip(!title, "data-heavy test runs on desktop projects only");
    test.setTimeout(120_000);

    const viewer = await createReader("f2v");
    const reviewer = await createReader("f2r");
    const hidden = await createReader("f2p");
    const authors = [viewer, reviewer, hidden];
    const bookId = await bookIdByTitle(viewer, title);
    const otherId = await bookIdByTitle(viewer, OTHER_BOOK);

    try {
      await completeOnboarding(viewer);
      const { error: privError } = await hidden.client
        .from("profiles")
        .update({ visibility: "private" })
        .eq("id", hidden.id);
      if (privError) throw privError;

      // Start from a book with no ratings (a leftover from an interrupted run would show here).
      const { data: before } = await viewer.client.rpc("book_rating_stats", {
        p_book_ids: [bookId],
      });
      expect(
        before?.[0]?.rating_count ?? null,
        "book has leftover ratings",
      ).toBeNull();

      // Two ratings: one with text, one rating-only.
      await postReview(reviewer, bookId, 4, "A gripping, atmospheric read.");
      await postReview(viewer, bookId, 4, null);

      // Log in as the viewer (UI), land on D1.
      await gotoReady(page, "/login");
      await page.getByLabel("Email").fill(viewer.email);
      await page.getByLabel("Password").fill(PASSWORD);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/discover$/);

      // D2 with two ratings: below the threshold, so no average and no count (D4a).
      await gotoReady(page, `/books/${bookId}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByText("Fewer than 3 ratings")).toBeVisible();
      await expect(page.getByText(/out of 5 · /)).toHaveCount(0);

      // Third rating, from a private reviewer the viewer does not follow.
      await postReview(hidden, bookId, 5, "PRIVATE review text");

      // F2 proper: D1 → D2 → Save → Back, with no reloads in between.
      await gotoReady(page, "/discover");
      const browse = page.getByRole("region", { name: "Browse" });
      const card = browse.getByRole("link", { name: new RegExp(`^${title}`) });
      await expect(browse.getByRole("listitem").first()).toBeVisible();
      expect(await browse.getByRole("listitem").count()).toBeLessThanOrEqual(
        24,
      );
      await expectNoAxeViolations(page);
      if ((await card.count()) === 0) {
        await browse.getByRole("link", { name: "Next page" }).click();
        await expect(page).toHaveURL(/\?after=/);
        await expect(
          browse.getByRole("link", { name: "Previous page" }),
        ).toBeVisible();
      }
      await card.scrollIntoViewIfNeeded();
      const d1Url = page.url();
      const d1Scroll = await page.evaluate(() => window.scrollY);
      await card.click();

      await expect(page).toHaveURL(new RegExp(`/books/${bookId}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByText("First published")).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Discover" }),
      ).not.toHaveAttribute("aria-current", "page");
      await expect(page.getByText("4.33 out of 5 · 3 ratings")).toBeVisible();
      const reviews = page
        .getByRole("region", { name: "Reviews" })
        .getByRole("listitem");
      await expect(reviews).toHaveCount(2); // the private review is absent, with no placeholder
      await expect(page.getByText("PRIVATE review text")).toHaveCount(0);
      await expect(page.getByText(`@${hidden.username}`)).toHaveCount(0);
      await expect(
        reviews.filter({ hasText: "A gripping, atmospheric read." }),
      ).toContainText("Rated 4 out of 5");
      await expect(
        reviews.filter({ hasText: `@${viewer.username}` }),
      ).toContainText("Rated 4 out of 5"); // rating-only row, listed without text
      await expectNoAxeViolations(page);

      await page.getByRole("button", { name: "Save to Want to Read" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Saved to Want to Read" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Save to Want to Read" }),
      ).toHaveCount(0);

      // Back to D1 at the same page and scroll position.
      await page.goBack();
      await expect(page).toHaveURL(d1Url);
      await expect(card).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(Math.max(0, d1Scroll - 50));

      // The save persisted: a fresh load of D2 shows the saved state and no Save button.
      await gotoReady(page, `/books/${bookId}`);
      await expect(page.getByText("Saved to Want to Read")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Save to Want to Read" }),
      ).toHaveCount(0);

      // P1 read-back (FR-020a, D18): the saved book is on My profile, with the reader's own review.
      await page.getByRole("link", { name: "Profile" }).click();
      await expect(page).toHaveURL(/\/profile$/);
      await expect(page.getByRole("link", { name: "Profile" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Reader f2v",
      );
      await expect(page.getByText(`@${viewer.username}`)).toBeVisible();
      await expect(
        page.getByRole("region", { name: "Want to Read" }).getByRole("link", {
          name: new RegExp(`^${title}`),
        }),
      ).toBeVisible();
      const ownReviews = page
        .getByRole("region", { name: "Reviews" })
        .getByRole("listitem");
      await expect(ownReviews).toHaveCount(1);
      await expect(ownReviews).toContainText(title);
      await expect(ownReviews).toContainText("Rated 4 out of 5");
      await expect(
        page.getByRole("region", { name: "Interests" }).getByRole("listitem"),
      ).not.toHaveCount(0);
      await expectNoAxeViolations(page);

      // I-2: a save that hits an existing row shows the stored status and changes nothing.
      await gotoReady(page, `/books/${otherId}`);
      const save = page.getByRole("button", { name: "Save to Want to Read" });
      await expect(save).toBeVisible();
      const { error: shelfError } = await viewer.client
        .from("shelf_entries")
        .insert({ book_id: otherId, status: "currently_reading" });
      if (shelfError) throw shelfError;
      await save.click();
      await expect(
        page
          .getByRole("status")
          .filter({ hasText: "You're currently reading this" }),
      ).toBeVisible();
      await expect(save).toHaveCount(0);
      const { data: row } = await viewer.client
        .from("shelf_entries")
        .select("status")
        .eq("user_id", viewer.id) // other readers' shelves can be visible too
        .eq("book_id", otherId)
        .single();
      expect(row?.status).toBe("currently_reading");
      await page.reload();
      await expect(
        page.getByText("You're currently reading this"),
      ).toBeVisible();
      await expect(save).toHaveCount(0);
    } finally {
      // Each reader deletes their own reviews (RLS: owner only), leaving the book with no ratings.
      for (const a of authors) {
        await a.client
          .from("posts")
          .delete()
          .eq("author_id", a.id)
          .eq("book_id", bookId);
      }
    }
  });

  test("empty My profile, and unknown or malformed book ids show Book not found", async ({
    page,
  }, testInfo) => {
    // Needs a signed-in, onboarded reader; desktop projects only to stay within the Auth rate limit.
    test.skip(
      !BOOK_FOR_PROJECT[testInfo.project.name],
      "desktop projects only",
    );
    const reader = await createReader("f2n");
    await completeOnboarding(reader);
    await gotoReady(page, "/login");
    await page.getByLabel("Email").fill(reader.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/discover$/);

    // P1 for a reader with nothing saved: empty states with a next step.
    await page.getByRole("link", { name: "Profile" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Nothing saved yet")).toBeVisible();
    await expect(page.getByText("No reviews yet")).toBeVisible();
    await expect(page.getByText("No reading updates yet")).toBeVisible();
    await expectNoAxeViolations(page);

    for (const path of [
      "/books/00000000-0000-4000-8000-000000000000",
      "/books/not-a-book",
    ]) {
      await gotoReady(page, path);
      await expect(
        page.getByRole("heading", { name: "Book not found" }),
      ).toBeVisible();
    }
    await expectNoAxeViolations(page);
  });
});

test("guests are sent to log in from book pages", async ({ page }) => {
  await page.goto("/books/00000000-0000-4000-8000-000000000000");
  await expect(page).toHaveURL(/\/login$/);
});
