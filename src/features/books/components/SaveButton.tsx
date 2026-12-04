"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { saveToWantToRead } from "@/features/books/actions";
import {
  SAVED_MESSAGE,
  type ShelfStatus,
  shelfState,
} from "@/features/books/shelf";

/**
 * D2 shelf action (DISC-5). No row → Save button; want_to_read → saved; currently_reading / read →
 * the status as text and no Save (I-2). Save disables while saving, then confirms in a live region.
 */
export function SaveButton({
  bookId,
  initialStatus,
}: {
  bookId: string;
  initialStatus: ShelfStatus | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const state = shelfState(status);

  return (
    <div className="flex flex-col gap-2">
      {state.kind === "can-save" ? (
        <Button
          busy={pending}
          busyLabel="Saving…"
          className="self-start"
          onClick={() =>
            startTransition(async () => {
              const result = await saveToWantToRead(bookId);
              if ("error" in result) {
                setError(result.error);
              } else {
                setError(null);
                setStatus(result.status);
              }
            })
          }
        >
          Save to Want to Read
        </Button>
      ) : null}
      {/* One live region for every outcome, so the confirmation is announced. */}
      <p role="status" className="font-medium">
        {state.kind === "saved"
          ? SAVED_MESSAGE
          : state.kind === "status"
            ? state.message
            : null}
      </p>
      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
