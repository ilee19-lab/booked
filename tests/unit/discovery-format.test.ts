import { describe, expect, it } from "vitest";
import {
  authorLine,
  becauseYouLike,
  ratingSummary,
  reviewDate,
  reviewRating,
} from "@/features/discovery/format";

describe("becauseYouLike (D9 explanation)", () => {
  it("returns null with no tags", () => expect(becauseYouLike([])).toBeNull());
  it("one, two and three names", () => {
    expect(becauseYouLike(["Fantasy"])).toBe("Because you like Fantasy");
    expect(becauseYouLike(["Fantasy", "Found family"])).toBe(
      "Because you like Fantasy and Found family",
    );
    expect(becauseYouLike(["A", "B", "C"])).toBe("Because you like A, B and C");
  });
  it("more than three adds 'and N more'", () => {
    expect(becauseYouLike(["A", "B", "C", "D", "E"])).toBe(
      "Because you like A, B, C and 2 more",
    );
  });
});

describe("ratingSummary", () => {
  it("hides averages below the 3-rating threshold", () => {
    expect(ratingSummary({ rating_count: null, rating_average: null })).toBe(
      "Fewer than 3 ratings",
    );
    expect(ratingSummary(undefined)).toBe("Fewer than 3 ratings");
  });
  it("shows the average with two decimals (spec 05 §11: 4, 4, 5 → 4.33)", () => {
    expect(ratingSummary({ rating_count: 3, rating_average: 4.33 })).toBe(
      "4.33 out of 5 · 3 ratings",
    );
    expect(ratingSummary({ rating_count: 4, rating_average: 4.25 })).toBe(
      "4.25 out of 5 · 4 ratings",
    );
    expect(ratingSummary({ rating_count: 12, rating_average: 4 })).toBe(
      "4.00 out of 5 · 12 ratings",
    );
  });
});

describe("authorLine", () => {
  it("joins authors", () => expect(authorLine(["A", "B"])).toBe("A, B"));
  it("falls back when empty", () =>
    expect(authorLine([])).toBe("Unknown author"));
});

describe("review card text (DISC-4)", () => {
  it("states the rating in words", () =>
    expect(reviewRating(4)).toBe("Rated 4 out of 5"));
  it("formats the date in UTC so server and browser agree", () => {
    expect(reviewDate("2026-12-04T23:30:00Z")).toBe("Dec 4, 2026");
    expect(reviewDate("2026-12-05T00:30:00+02:00")).toBe("Dec 4, 2026");
  });
});
