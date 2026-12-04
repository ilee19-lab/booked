"use client";

import { useEffect, useState } from "react";
import { TextField } from "@/components/ui/Field";
import { USERNAME_TAKEN } from "@/lib/errors";
import { usernameSchema } from "@/lib/validation";

export type Availability =
  "idle" | "checking" | "available" | "taken" | "unknown";

/** Calls the guest-callable public.is_username_available (I-1). Returns a boolean only. */
export type AvailabilityChecker = (username: string) => Promise<boolean>;

/**
 * G2 username field (UX §4.7): format hint, live availability (checking / available / taken),
 * clear uppercase message. The check runs only after the value passes format validation, debounced.
 * The check is advisory; sign-up still handles a race on the unique constraint.
 */
export function UsernameField({
  value,
  onChange,
  check,
  serverError,
  onAvailabilityChange,
  debounceMs = 400,
}: {
  value: string;
  onChange: (value: string) => void;
  check: AvailabilityChecker;
  serverError?: string;
  onAvailabilityChange?: (state: Availability) => void;
  debounceMs?: number;
}) {
  const [touched, setTouched] = useState(false);
  // The last answer from the server, remembered with the name it was for. Availability is derived
  // from it during render, so the effect only sets state from the async callback.
  const [result, setResult] = useState<{
    name: string;
    state: "available" | "taken" | "unknown";
  } | null>(null);

  const parsed = usernameSchema.safeParse(value);
  const formatError = parsed.success
    ? undefined
    : parsed.error.issues[0]?.message;
  const normalized = parsed.success ? parsed.data : "";

  const availability: Availability = !normalized
    ? "idle"
    : result?.name === normalized
      ? result.state
      : "checking";

  useEffect(() => {
    if (!normalized) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const free = await check(normalized);
        if (current)
          setResult({ name: normalized, state: free ? "available" : "taken" });
      } catch {
        if (current) setResult({ name: normalized, state: "unknown" });
      }
    }, debounceMs);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [normalized, check, debounceMs]);

  useEffect(() => {
    onAvailabilityChange?.(availability);
  }, [availability, onAvailabilityChange]);

  const error =
    serverError ??
    (touched && value !== "" ? formatError : undefined) ??
    (availability === "taken" ? USERNAME_TAKEN : undefined);

  const status =
    availability === "checking" ? (
      <span className="text-muted">Checking availability…</span>
    ) : availability === "available" ? (
      <span className="text-success font-medium">✓ Available</span>
    ) : availability === "unknown" ? (
      <span className="text-muted">
        We couldn&apos;t check this name right now.
      </span>
    ) : null;

  return (
    <TextField
      label="Username"
      name="username"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      hint="3–30 lowercase letters, numbers, or underscores. You can't change it later."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setTouched(true)}
      error={error}
      status={status}
      required
    />
  );
}
