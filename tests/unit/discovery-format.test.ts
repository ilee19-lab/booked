import { describe, expect, it } from "vitest";
import {
  authorLine,
  becauseYouLike,
  ratingSummary,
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
  it("shows the average with one decimal", () => {
    expect(ratingSummary({ rating_count: 4, rating_average: 4.25 })).toBe(
      "4.3 out of 5 · 4 ratings",
    );
  });
});

describe("authorLine", () => {
  it("joins authors", () => expect(authorLine(["A", "B"])).toBe("A, B"));
  it("falls back when empty", () =>
    expect(authorLine([])).toBe("Unknown author"));
});
