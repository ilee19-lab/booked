"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { ErrorBanner } from "@/components/ui/Status";
import { updateProfile } from "@/features/profiles/actions";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  fieldErrors,
  profileUpdateSchema,
} from "@/lib/validation";

/**
 * O1 Profile setup (AUTH-3). Sends only display_name and bio through the allowlisted action.
 * Avatar upload is deferred (approved slice plan, decision 5b).
 */
export function ProfileSetupForm({
  initial,
}: {
  initial: { display_name: string; bio: string | null };
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.display_name);
  const [bio, setBio] = useState(initial.bio ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const payload = { display_name: displayName, bio };
    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setBusy(true);
    const result = await updateProfile(payload);
    if (result.ok) {
      router.push("/onboarding/privacy");
      return;
    }
    setBusy(false);
    setErrors(result.errors ?? {});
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
        label="Display name"
        name="display_name"
        maxLength={DISPLAY_NAME_MAX}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        error={errors.display_name}
        required
      />
      <TextArea
        label="Bio (optional)"
        name="bio"
        hint="A sentence or two about what you like to read."
        maxLength={BIO_MAX}
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        error={errors.bio}
      />
      <Button type="submit" busy={busy} busyLabel="Saving…">
        Continue
      </Button>
    </form>
  );
}
