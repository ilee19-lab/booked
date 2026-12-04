import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shelfState } from "@/features/books/shelf";

// DISC-5 Save to Want to Read (spec 05 §4, I-2). The server action is mocked; the database side
// (insert-only grant, unique row per user and book) is covered by pgTAP and the e2e test.
const save = vi.fn();
vi.mock("@/features/books/actions", () => ({
  saveToWantToRead: (id: string) => save(id),
}));

const { SaveButton } = await import("@/features/books/components/SaveButton");
const BOOK = "00000000-0000-4000-8000-000000000001";

describe("shelfState (I-2: never overwrite)", () => {
  it("offers Save only when the book is not on a shelf", () => {
    expect(shelfState(null)).toEqual({ kind: "can-save" });
    expect(shelfState("want_to_read")).toEqual({ kind: "saved" });
    expect(shelfState("currently_reading")).toEqual({
      kind: "status",
      message: "You're currently reading this",
    });
    expect(shelfState("read")).toEqual({
      kind: "status",
      message: "You've read this",
    });
  });
});

describe("SaveButton", () => {
  beforeEach(() => save.mockReset());

  it("saves, confirms in a live region, and removes the button", async () => {
    save.mockResolvedValue({ status: "want_to_read" });
    render(<SaveButton bookId={BOOK} initialStatus={null} />);
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Save to Want to Read" }),
      );
    });
    expect(save).toHaveBeenCalledWith(BOOK);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Saved to Want to Read",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows the stored status when the save hits an existing row", async () => {
    save.mockResolvedValue({ status: "read" });
    render(<SaveButton bookId={BOOK} initialStatus={null} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(screen.getByRole("status")).toHaveTextContent("You've read this");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the button and reports an error when saving fails", async () => {
    save.mockResolvedValue({
      error: "Something went wrong. Please try again.",
    });
    render(<SaveButton bookId={BOOK} initialStatus={null} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(
      screen.getByRole("button", { name: "Save to Want to Read" }),
    ).toBeEnabled();
  });

  it.each([
    ["currently_reading", "You're currently reading this"],
    ["read", "You've read this"],
    ["want_to_read", "Saved to Want to Read"],
  ] as const)("offers no Save for %s", (status, text) => {
    render(<SaveButton bookId={BOOK} initialStatus={status} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });
});
