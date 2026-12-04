"use client";

import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/Status";
import { GENERIC_ERROR } from "@/lib/errors";

// P1 error state: load failure with retry (UX §7). Never shows the raw error.
export default function ProfileError({ reset }: { reset: () => void }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">My profile</h1>
      <ErrorBanner
        action={
          <Button variant="secondary" onClick={reset}>
            Try again
          </Button>
        }
      >
        {GENERIC_ERROR}
      </ErrorBanner>
    </div>
  );
}
