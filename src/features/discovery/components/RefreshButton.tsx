"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { refreshRecommendations } from "@/features/discovery/actions";

/** Refresh disables while running (spec 05 §5) and reports failure in text. */
export function RefreshButton() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="secondary"
        busy={pending}
        busyLabel="Refreshing…"
        onClick={() =>
          startTransition(async () => {
            const result = await refreshRecommendations();
            setError(result.error ?? null);
          })
        }
      >
        Refresh
      </Button>
      <p role="status" className="text-danger text-sm">
        {error}
      </p>
    </div>
  );
}
