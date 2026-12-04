import { describe, expect, it } from "vitest";
import {
  browseRequest,
  decodeCursor,
  encodeCursor,
} from "@/features/discovery/cursor";

// DISC-2 catalog paging cursor: opaque, URL-safe, validated; anything malformed means "first page".
const ID = "00000000-0000-4000-8000-000000000001";

describe("browse cursor", () => {
  it("round-trips titles with punctuation, quotes and non-ASCII", () => {
    for (const title of [
      "Dune",
      'The "Best", (Worst) Book',
      "Ça & 100% — ünïcode",
    ]) {
      const raw = encodeCursor([title, ID]);
      expect(raw).toMatch(/^[A-Za-z0-9_-]+$/); // safe in a URL without escaping
      expect(decodeCursor(raw)).toEqual([title, ID]);
    }
  });

  it("rejects malformed cursors", () => {
    const bad = [
      undefined,
      "",
      "not-base64!!",
      Buffer.from("[]").toString("base64url"),
      Buffer.from('["Dune"]').toString("base64url"),
      Buffer.from('["Dune","not-a-uuid"]').toString("base64url"),
      Buffer.from(`["", "${ID}"]`).toString("base64url"),
      Buffer.from(`["${"x".repeat(1001)}","${ID}"]`).toString("base64url"),
      Buffer.from(`["Dune","${ID}","extra"]`).toString("base64url"),
      ["a", "b"],
    ];
    for (const raw of bad) expect(decodeCursor(raw)).toBeNull();
  });

  it("reads the direction from the URL, defaulting to the first page", () => {
    const c = encodeCursor(["Dune", ID]);
    expect(browseRequest({})).toEqual({ direction: "first" });
    expect(browseRequest({ after: c })).toEqual({
      direction: "after",
      cursor: ["Dune", ID],
    });
    expect(browseRequest({ before: c })).toEqual({
      direction: "before",
      cursor: ["Dune", ID],
    });
    expect(browseRequest({ after: c, before: c })).toEqual({
      direction: "first",
    });
    expect(browseRequest({ after: "garbage" })).toEqual({ direction: "first" });
  });
});
