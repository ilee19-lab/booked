import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { reviewSchema } from "@/lib/validation";

// POST-2 H2 Write review (spec 06 §5, §11). The server action is mocked; the database side
// (insert grant, one-review unique index, CHECK) is covered by pgTAP and the e2e test.
const publish = vi.fn();
vi.mock("@/features/books/actions", () => ({
  publishReview: (input: unknown) => publish(input),
}));
const { ReviewForm } = await import("@/features/books/components/ReviewForm");
const BOOK = "00000000-0000-4000-8000-000000000001";

describe("reviewSchema", () => {
  it("requires a whole rating from 1 to 5", () => {
    for (const rating of [undefined, 0, 6, 2.5])
      expect(
        reviewSchema.safeParse({ bookId: BOOK, rating, body: "" }).success,
      ).toBe(false);
    expect(
      reviewSchema.safeParse({ bookId: BOOK, rating: 3, body: "" }).success,
    ).toBe(true);
  });
  it("stores empty text as null and caps text at 5,000 characters", () => {
    expect(
      reviewSchema.parse({ bookId: BOOK, rating: 4, body: "   " }).body,
    ).toBeNull();
    expect(
      reviewSchema.parse({ bookId: BOOK, rating: 4, body: "Great" }).body,
    ).toBe("Great");
    const long = reviewSchema.safeParse({
      bookId: BOOK,
      rating: 4,
      body: "x".repeat(5001),
    });
    expect(long.success).toBe(false);
  });
  it("rejects a malformed book id", () =>
    expect(
      reviewSchema.safeParse({ bookId: "nope", rating: 4, body: "" }).success,
    ).toBe(false));
});

describe("ReviewForm", () => {
  beforeEach(() => publish.mockReset());

  it("blocks publishing without a rating and saves nothing", async () => {
    render(<ReviewForm bookId={BOOK} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    });
    expect(screen.getByText("Choose a rating")).toBeInTheDocument();
    expect(publish).not.toHaveBeenCalled();
  });

  it("announces each star and shows the rating-only notice while text is empty", () => {
    render(<ReviewForm bookId={BOOK} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    fireEvent.click(screen.getByRole("radio", { name: "3 of 5 stars" }));
    expect(
      screen.getByText("3 of 5 stars", { selector: "p" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/won't appear in the feed/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Review (optional)"), {
      target: { value: "Loved it" },
    });
    expect(screen.queryByText(/won't appear in the feed/)).toBeNull();
  });

  it("sends the rating and text, and keeps input when publishing fails", async () => {
    publish.mockResolvedValue({
      errors: { form: "You've already reviewed this book" },
    });
    render(<ReviewForm bookId={BOOK} />);
    fireEvent.click(screen.getByRole("radio", { name: "5 of 5 stars" }));
    fireEvent.change(screen.getByLabelText("Review (optional)"), {
      target: { value: "A favourite" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    });
    expect(publish).toHaveBeenCalledWith({
      bookId: BOOK,
      rating: 5,
      body: "A favourite",
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You've already reviewed this book",
    );
    expect(screen.getByLabelText("Review (optional)")).toHaveValue(
      "A favourite",
    );
  });
});
