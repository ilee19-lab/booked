import { describe, expect, it } from "vitest";
import { countsLine, initials, updateLabel } from "@/features/profiles/format";

// PROF-1 P1 display rules (UX §4.5, §4.6).
describe("countsLine", () => {
  it("pluralizes followers; following is invariant", () => {
    expect(countsLine(0, 0)).toBe("0 followers · 0 following");
    expect(countsLine(1, 1)).toBe("1 follower · 1 following");
    expect(countsLine(12, 3)).toBe("12 followers · 3 following");
  });
});

describe("initials", () => {
  it("takes up to two initials", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("  mary   ann  evans ")).toBe("MA");
    expect(initials("Zoë")).toBe("Z");
    expect(initials("   ")).toBe("?");
  });
});

describe("updateLabel", () => {
  it("labels each update type, progress with its percentage", () => {
    expect(updateLabel("started", null)).toBe("Started");
    expect(updateLabel("progress", 40)).toBe("Progress · 40%");
    expect(updateLabel("progress", null)).toBe("Progress");
    expect(updateLabel("finished", null)).toBe("Finished");
  });
});
