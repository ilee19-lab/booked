import { describe, expect, it } from "vitest";
import {
  findViolations,
  isClientFile,
} from "../../scripts/check-forbidden.mjs";

// Proves the static check from spec 01 §12 actually catches what it is meant to catch.
describe("check-forbidden", () => {
  it("flags getSession() in server code", () => {
    const result = findViolations([
      {
        path: "src/features/auth/actions.ts",
        content: "const { data } = await supabase.auth.getSession();",
      },
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      line: 1,
      rule: expect.stringContaining("getSession"),
    });
  });

  it("allows getSession() in a 'use client' file", () => {
    const content = '// comment\n"use client";\nsupabase.auth.getSession();';
    expect(isClientFile(content)).toBe(true);
    expect(findViolations([{ path: "src/components/x.tsx", content }])).toEqual(
      [],
    );
  });

  it("does not treat a file as client code when the directive is not first", () => {
    const content =
      'import x from "y";\n"use client";\nsupabase.auth.getSession();';
    expect(isClientFile(content)).toBe(false);
    expect(findViolations([{ path: "src/lib/x.ts", content }])).toHaveLength(1);
  });

  it("flags the service-role key anywhere, including client files", () => {
    const result = findViolations([
      {
        path: "src/lib/admin.ts",
        content: "process.env.SUPABASE_SERVICE_ROLE_KEY",
      },
      {
        path: "src/components/y.tsx",
        content:
          '"use client";\nconst k = process.env.SUPABASE_SERVICE_ROLE_KEY;',
      },
    ]);
    expect(result.map((v) => v.path)).toEqual([
      "src/lib/admin.ts",
      "src/components/y.tsx",
    ]);
  });

  it("passes clean code that uses getUser()", () => {
    const content = "const { data } = await supabase.auth.getUser();";
    expect(findViolations([{ path: "src/lib/x.ts", content }])).toEqual([]);
  });
});
