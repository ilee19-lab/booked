"use client";

import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox, TextField } from "@/components/ui/Field";
import { ErrorBanner, SuccessMessage } from "@/components/ui/Status";
import { signUp } from "@/features/auth/actions";
import { USERNAME_TAKEN } from "@/lib/errors";
import { createClient } from "@/lib/supabase/browser";
import { DISPLAY_NAME_MAX, fieldErrors, signUpSchema } from "@/lib/validation";
import { type Availability, UsernameField } from "./UsernameField";

const checkAvailability = async (username: string) => {
  const { data, error } = await createClient().rpc("is_username_available", {
    p_username: username,
  });
  if (error) throw error;
  return data === true;
};

/** G2 Sign up (AUTH-2). */
export function SignUpForm() {
  const [values, setValues] = useState({
    email: "",
    password: "",
    username: "",
    displayName: "",
    ageConfirmed: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [availability, setAvailability] = useState<Availability>("idle");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const set = <K extends keyof typeof values>(
    key: K,
    value: (typeof values)[K],
  ) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      const next = { ...e };
      delete next[key];
      delete next.form;
      return next;
    });
  };

  const onAvailability = useCallback(
    (a: Availability) => setAvailability(a),
    [],
  );

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = signUpSchema.safeParse(values);
    const clientErrors = parsed.success ? {} : fieldErrors(parsed.error);
    if (availability === "taken") clientErrors.username = USERNAME_TAKEN;
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }
    setBusy(true);
    const result = await signUp(parsed.data);
    setBusy(false);
    if (result.ok) {
      setDone(true);
      return;
    }
    setErrors(result.errors ?? {});
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <SuccessMessage>
          Check your email to verify your account.
        </SuccessMessage>
        <p>
          We sent a link to <strong>{values.email.trim()}</strong>. After you
          verify, log in to set up your profile.
        </p>
        <Link
          href="/login"
          className="text-accent underline underline-offset-4"
        >
          Go to log in
        </Link>
      </div>
    );
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
    >
      {errors.form ? <ErrorBanner>{errors.form}</ErrorBanner> : null}
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(e) => set("email", e.target.value)}
        error={errors.email}
        required
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={(e) => set("password", e.target.value)}
        error={errors.password}
        required
      />
      <UsernameField
        value={values.username}
        onChange={(v) => set("username", v)}
        check={checkAvailability}
        serverError={errors.username}
        onAvailabilityChange={onAvailability}
      />
      <TextField
        label="Display name"
        name="displayName"
        autoComplete="nickname"
        maxLength={DISPLAY_NAME_MAX}
        value={values.displayName}
        onChange={(e) => set("displayName", e.target.value)}
        error={errors.displayName}
        required
      />
      <Checkbox
        label="I confirm I am 13 or older"
        name="ageConfirmed"
        checked={values.ageConfirmed}
        onChange={(e) => set("ageConfirmed", e.target.checked)}
        error={errors.ageConfirmed}
        required
      />
      <Button type="submit" busy={busy} busyLabel="Creating account…">
        Create account
      </Button>
      <p className="text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-accent underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </form>
  );
}
