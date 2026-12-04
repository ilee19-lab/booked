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
});
