import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LandingPage from "@/app/(guest)/page";

// Proves Vitest + Testing Library + jsdom work and the "@/..." alias resolves.
// G1 is static (D17): it renders without any data request.
describe("G1 landing page", () => {
  it("renders the value proposition and both calls to action", () => {
    render(<LandingPage />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
      "href",
      "/signup",
    );
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows real covers for the four example books, decorative, from fixed cover IDs", () => {
    render(<LandingPage />);
    const covers = screen.getAllByTestId("book-cover");
    expect(covers).toHaveLength(4);
    for (const [img, id] of covers.map(
      (c, i) => [c, [14627509, 11200092, 14348537, 10201431][i]] as const,
    )) {
      expect(img).toHaveAttribute("alt", "");
      expect(decodeURIComponent(img.getAttribute("src") ?? "")).toContain(
        `https://covers.openlibrary.org/b/id/${id}-L.jpg`,
      );
    }
  });
});
