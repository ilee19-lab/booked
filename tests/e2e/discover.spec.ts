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
const REVIEW_BOOK_FOR_PROJECT: Record<string, string> = {
  "chromium-desktop": "Dune",
  "webkit-desktop": "Sapiens",
  "firefox-desktop": "Educated",
}; // used by the H2 write-review test (POST-2), one per engine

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

// A cover image must come from the app's own image endpoint (Next.js image handling), never straight from
// Open Library, and point at an Open Library cover-ID URL. The src may be a path or an absolute URL on the
// app's origin, so it is parsed rather than matched as text. The image itself is not loaded here.
async function expectAppServedCover(page: Page, src: string | null) {
  expect(src, "cover has no src").not.toBeNull();
  const url = new URL(src!, page.url());
  expect(url.origin).toBe(new URL(page.url()).origin);
  expect(url.pathname).toBe("/_next/image");
  expect(url.searchParams.get("url")).toMatch(
    /^https:\/\/covers\.openlibrary\.org\/b\/id\/[1-9]\d*-L\.jpg$/,
  );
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

      // Covers (D10 narrowed, migration 13): readers' browsers must never contact Open Library; the app server
      // fetches covers through Next.js image handling. Recorded from here to the end of the flow.
      const openLibraryRequests: string[] = [];
      page.on("request", (req) => {
        if (/openlibrary\.org|archive\.org/.test(new URL(req.url()).hostname))
          openLibraryRequests.push(req.url());
      });

      // Log in as the viewer (UI), land on D1.
      await gotoReady(page, "/login");
      await page.getByLabel("Email").fill(viewer.email);
      await page.getByLabel("Password").fill(PASSWORD);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/home$/);

      // D2 with two ratings: below the threshold, so no average and no count (D4a).
      await gotoReady(page, `/books/${bookId}`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByText("Fewer than 3 ratings")).toBeVisible();
      await expect(page.getByText(/out of 5 · /)).toHaveCount(0);

      // Third rating, from a private reviewer the viewer does not follow.
      await postReview(hidden, bookId, 5, "PRIVATE review text");

      // H1 feed (FEED-1): the public review with text appears; the rating-only review and the
      // private reviewer's review do not.
      await gotoReady(page, "/home");
      await expect(
        page.getByRole("heading", { level: 1, name: "Home" }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "Home" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const reviewerCard = page.getByRole("article", {
        name: new RegExp(`@${reviewer.username}`),
      });
      await expect(reviewerCard).toContainText("A gripping, atmospheric read.");
      await expect(reviewerCard).toContainText("Rated 4 out of 5");
      await expect(page.getByText("PRIVATE review text")).toHaveCount(0);
      await expect(
        page.getByRole("article", { name: new RegExp(`@${viewer.username}`) }),
      ).toHaveCount(0);
      await expectNoAxeViolations(page);

      // F2 proper: D1 → D2 → Save → Back, with no reloads in between.
      await gotoReady(page, "/discover");
      const browse = page.getByRole("region", { name: "Browse" });
      const card = browse.getByRole("link", { name: new RegExp(`^${title}`) });
      await expect(browse.getByRole("listitem").first()).toBeVisible();
      // Seed books show their cover: decorative (empty alt) and served by the app's own image endpoint. Only the
      // markup is checked, so the test does not depend on Open Library being reachable.
      const d1Cover = browse.getByTestId("book-cover").first();
      await expect(d1Cover).toHaveAttribute("alt", "");
      await expectAppServedCover(page, await d1Cover.getAttribute("src"));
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
      const d2Cover = page.getByTestId("book-cover");
      await expect(d2Cover).toHaveCount(1);
      await expect(d2Cover).toHaveAttribute("alt", "");
      await expectAppServedCover(page, await d2Cover.getAttribute("src"));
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

      expect(openLibraryRequests, "browser contacted Open Library").toEqual([]);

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

  test("empty My profile, write a review, and unknown or malformed book ids show Book not found", async ({
    page,
  }, testInfo) => {
    // Needs a signed-in, onboarded reader; desktop projects only to stay within the Auth rate limit.
    test.skip(
      !BOOK_FOR_PROJECT[testInfo.project.name],
      "desktop projects only",
    );
    test.setTimeout(90_000);
    const reader = await createReader("f2n");
    await completeOnboarding(reader);
    await gotoReady(page, "/login");
    await page.getByLabel("Email").fill(reader.email);
    await page.getByLabel("Password").fill(PASSWORD);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/home$/);

    // P1 for a reader with nothing saved yet: empty states with a next step.
    await page.getByRole("link", { name: "Profile" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Nothing saved yet")).toBeVisible();
    await expect(page.getByText("No reviews yet")).toBeVisible();
    await expect(page.getByText("No reading updates yet")).toBeVisible();
    await expectNoAxeViolations(page);

    // H2 Write review (POST-2, F3 from D2): rating required, publish, one review per book.
    const reviewTitle = REVIEW_BOOK_FOR_PROJECT[testInfo.project.name];
    const reviewBookId = await bookIdByTitle(reader, reviewTitle);
    try {
      await gotoReady(page, `/books/${reviewBookId}`);
      await page.getByRole("link", { name: "Write a review" }).click();
      await expect(page).toHaveURL(
        new RegExp(`/books/${reviewBookId}/review$`),
      );
      await page.waitForLoadState("networkidle");
      await expect(page.getByText(/won't appear in the feed/)).toBeVisible();
      await expectNoAxeViolations(page);
      await page.getByRole("button", { name: "Publish" }).click();
      await expect(page.getByText("Choose a rating")).toBeVisible();
      // Click the visible star (the radio itself is visually hidden), then confirm it is checked.
      await page.locator('label:has(input[aria-label="4 of 5 stars"])').click();
      await expect(
        page.getByRole("radio", { name: "4 of 5 stars" }),
      ).toBeChecked();
      await page
        .getByLabel("Review (optional)")
        .fill("Sand, politics and prophecy.");
      await expect(page.getByText(/won't appear in the feed/)).toHaveCount(0);
      await page.getByRole("button", { name: "Publish" }).click();
      await expect(page).toHaveURL(
        new RegExp(`/books/${reviewBookId}[?]published=review$`),
      );
      await expect(
        page.getByRole("status").filter({ hasText: "Review published" }),
      ).toBeVisible();
      // Other readers may have reviewed this book too; check this reader's own review only.
      const listed = page
        .getByRole("region", { name: "Reviews" })
        .getByRole("listitem")
        .filter({ hasText: `@${reader.username}` });
      await expect(listed).toHaveCount(1);
      await expect(listed).toContainText("Sand, politics and prophecy.");
      await expect(listed).toContainText("Rated 4 out of 5");

      // H1 Load more: 21 reading updates by this reader guarantee more than one page.
      const updates = Array.from({ length: 21 }, (_, i) => ({
        book_id: reviewBookId,
        post_type: "reading_update" as const,
        update_type: "progress" as const,
        progress_percent: i + 1,
        body: null,
      }));
      for (const u of updates) {
        const { error: upError } = await reader.client.from("posts").insert(u);
        if (upError) throw upError;
      }
      await gotoReady(page, "/home");
      const cards = page.getByRole("article");
      await expect(cards).toHaveCount(20);
      await expect(
        page
          .getByRole("article", { name: new RegExp(`@${reader.username}`) })
          .first(),
      ).toContainText("Progress · 21%"); // newest first (other tests may post too)
      await page.getByRole("button", { name: "Load more" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: /more posts? loaded/ }),
      ).toBeVisible();
      const ids = await page
        .locator("article")
        .evaluateAll((els) =>
          els.map((e) => e.getAttribute("aria-labelledby")),
        );
      expect(ids.length).toBeGreaterThan(20);
      expect(new Set(ids).size).toBe(ids.length); // no duplicates
      await expect(page.getByText("Progress · 1%")).toBeVisible();
      await expectNoAxeViolations(page);

      // A second review of the same book is not possible: H2 shows the read-only state.
      await gotoReady(page, `/books/${reviewBookId}/review`);
      await expect(
        page.getByText("You've already reviewed this book"),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(
        0,
      );
      const { error: dupError } = await reader.client.from("posts").insert({
        book_id: reviewBookId,
        post_type: "review",
        rating: 1,
        body: null,
      });
      expect(dupError?.code).toBe("23505");
    } finally {
      await reader.client
        .from("posts")
        .delete()
        .eq("author_id", reader.id)
        .eq("book_id", reviewBookId);
    }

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
