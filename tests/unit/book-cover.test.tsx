import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookCover } from "@/components/books/BookCover";
import { coverImageUrl } from "@/components/books/cover";

// Book covers (D10 narrowed to the verified seed books; migration 13). The cover ID is stored, the URL is built at
// render time, and any missing or failing cover falls back to the placeholder (UX §4.1–4.2).

describe("coverImageUrl", () => {
  it("builds the Open Library cover-ID URL", () => {
    expect(coverImageUrl(12356249)).toBe(
      "https://covers.openlibrary.org/b/id/12356249-L.jpg",
    );
  });

  it("returns null for anything that is not a positive whole number", () => {
    for (const bad of [null, undefined, 0, -5, 1.5, Number.NaN, Infinity])
      expect(coverImageUrl(bad)).toBeNull();
  });
});

describe("BookCover", () => {
  const props = {
    seed: "book-1",
    title: "Six of Crows",
    author: "Leigh Bardugo",
    sizes: "200px",
  };

  it("shows the cover image as decorative (empty alt text)", () => {
    const { container } = render(<BookCover coverId={123} {...props} />);
    const img = screen.getByTestId("book-cover");
    expect(img).toHaveAttribute("alt", "");
    // Unit tests do not load next.config.ts, so the address is checked here and the "served through the app,
    // never straight from Open Library" rule is checked in the browser (tests/e2e/discover.spec.ts).
    expect(decodeURIComponent(img.getAttribute("src") ?? "")).toContain(
      "https://covers.openlibrary.org/b/id/123-L.jpg",
    );
    expect(container.textContent).not.toContain("Six of Crows");
  });

  it("shows the placeholder when the book has no cover", () => {
    const { container } = render(<BookCover coverId={null} {...props} />);
    expect(screen.queryByTestId("book-cover")).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(
      "Six of Crows",
    );
  });

  it("falls back to the placeholder when the image fails to load", () => {
    const { container } = render(<BookCover coverId={123} {...props} />);
    fireEvent.error(screen.getByTestId("book-cover"));
    expect(screen.queryByTestId("book-cover")).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(
      "Six of Crows",
    );
  });
});
