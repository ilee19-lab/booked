import { type BrowseCursor, browseCursorSchema } from "@/lib/validation";

// Catalog browse cursor (DISC-2): base64url of the JSON pair [title, id]. Opaque in the URL, and
// validated on the way back in. Anything malformed (edited by hand, truncated) means "first page".

export function encodeCursor(cursor: BrowseCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeCursor(raw: unknown): BrowseCursor | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 4096)
    return null;
  try {
    const json: unknown = JSON.parse(
      Buffer.from(raw, "base64url").toString("utf8"),
    );
    const parsed = browseCursorSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export type BrowseRequest =
  | { direction: "first" }
  | { direction: "after" | "before"; cursor: BrowseCursor };

/** Reads ?after= or ?before= from the D1 URL. Both present or either invalid → first page. */
export function browseRequest(params: {
  after?: string | string[];
  before?: string | string[];
}): BrowseRequest {
  const after = decodeCursor(params.after);
  const before = decodeCursor(params.before);
  if (after && !params.before) return { direction: "after", cursor: after };
  if (before && !params.after) return { direction: "before", cursor: before };
  return { direction: "first" };
}
