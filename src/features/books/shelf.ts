import type { Database } from "@/lib/database.types";

// Save to Want to Read on D2 (DISC-5, decision I-2: never overwrite an existing shelf status).

export type ShelfStatus = Database["public"]["Enums"]["shelf_status"];

export type ShelfState =
  | { kind: "can-save" }
  | { kind: "saved" }
  | { kind: "status"; message: string };

/** What D2 offers for the reader's shelf row: Save only when there is no row. */
export function shelfState(status: ShelfStatus | null): ShelfState {
  switch (status) {
    case null:
      return { kind: "can-save" };
    case "want_to_read":
      return { kind: "saved" };
    // [Open · Wireframing] exact wording; UX D2 example text used as the default.
    case "currently_reading":
      return { kind: "status", message: "You're currently reading this" };
    case "read":
      return { kind: "status", message: "You've read this" };
  }
}

export const SAVED_MESSAGE = "Saved to Want to Read";
