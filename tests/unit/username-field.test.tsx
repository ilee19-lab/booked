import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UsernameField } from "@/features/auth/components/UsernameField";

function Harness({
  check,
  initial,
}: {
  check: (u: string) => Promise<boolean>;
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <UsernameField
      value={value}
      onChange={setValue}
      check={check}
      debounceMs={10}
    />
  );
}

describe("UsernameField availability states (spec 02 component test)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function settle() {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20);
    });
  }

  it("shows checking, then available", async () => {
    let resolve!: (v: boolean) => void;
    const check = vi.fn(() => new Promise<boolean>((r) => (resolve = r)));
    render(<Harness check={check} initial="reader_one" />);
    await settle();
    expect(screen.getByText("Checking availability…")).toBeInTheDocument();
    await act(async () => resolve(true));
    expect(screen.getByText("✓ Available")).toBeInTheDocument();
    expect(check).toHaveBeenCalledWith("reader_one");
  });

  it("shows the Username taken error when unavailable", async () => {
    const check = vi.fn(async () => false);
    render(<Harness check={check} initial="taken_name" />);
    await settle();
    expect(screen.getByText("Username taken")).toBeInTheDocument();
    expect(screen.getByLabelText(/username/i)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("does not call the server for an invalid format", async () => {
    const check = vi.fn(async () => true);
    render(<Harness check={check} initial="Bad Name!" />);
    await settle();
    expect(check).not.toHaveBeenCalled();
  });
});
