import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

// Proves the Vitest + Testing Library + jsdom setup works and the "@/..." path alias resolves.
describe("FND-1 placeholder page", () => {
  it("renders a level-1 heading", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Booked." }),
    ).toBeInTheDocument();
  });
});
