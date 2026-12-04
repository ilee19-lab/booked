"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { ErrorBanner, SuccessMessage } from "@/components/ui/Status";
import { logIn } from "@/features/auth/actions";
import { fieldErrors, logInSchema } from "@/lib/validation";

/** G3 Log in (AUTH-1). Password reset is deferred (approved slice plan), so no link to it yet. */
export function LogInForm({ verified }: { verified: boolean }) {
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = logInSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setBusy(true);
    // On success the action redirects (to onboarding or the app), so this only returns on failure.
    const result = await logIn(parsed.data);
    setBusy(false);
    setErrors(result?.errors ?? {});
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
    >
      {verified ? (
        <SuccessMessage>
          Your email is verified. Log in to continue.
        </SuccessMessage>
      ) : null}
      {errors.form ? <ErrorBanner>{errors.form}</ErrorBanner> : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
        error={errors.email}
        required
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={values.password}
        onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
        error={errors.password}
        required
      />
      <Button type="submit" busy={busy} busyLabel="Logging in…">
        Log in
      </Button>
      <p className="text-muted">
        New to Booked.?{" "}
        <Link
          href="/signup"
          className="text-accent underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
