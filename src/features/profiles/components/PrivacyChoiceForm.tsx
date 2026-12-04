"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, Notice } from "@/components/ui/Status";
import { updateProfile } from "@/features/profiles/actions";

type Visibility = "public" | "private";

const OPTIONS: { value: Visibility; title: string; description: string }[] = [
  {
    value: "public",
    title: "Public",
    description:
      "Anyone on Booked. can see your profile, reviews and reading updates.",
  },
  {
    value: "private",
    title: "Private",
    description:
      "People who don't follow you see only your name, username, avatar, follower and following counts, and a Request button.",
  },
];

/** O2 Privacy choice (AUTH-4). Public is preselected; sends only `visibility` (I-6). */
export function PrivacyChoiceForm({ initial }: { initial: Visibility }) {
  const router = useRouter();
  const [visibility, setVisibility] = useState<Visibility>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await updateProfile({ visibility });
    if (result.ok) {
      router.push("/onboarding/quiz");
      return;
    }
    setBusy(false);
    setError(
      result.errors?.form ?? Object.values(result.errors ?? {})[0] ?? null,
    );
  }

  return (
    <form method="post" onSubmit={onSubmit} className="flex flex-col gap-5">
      {error ? <ErrorBanner>{error}</ErrorBanner> : null}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-medium">Who can see your profile?</legend>
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={`rounded-card flex cursor-pointer items-start gap-3 border px-4 py-4 ${
              visibility === option.value
                ? "border-accent bg-surface-alt"
                : "border-border"
            }`}
          >
            <input
              type="radio"
              name="visibility"
              value={option.value}
              checked={visibility === option.value}
              onChange={() => setVisibility(option.value)}
              className="accent-accent mt-1 size-5"
            />
            <span className="flex flex-col gap-1">
              <span className="font-semibold">{option.title}</span>
              <span className="text-muted text-sm">{option.description}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <Notice title="Good to know">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Always visible: your avatar, and your comments on public posts (to
            people who can see that post).
          </li>
          <li>Your ratings count toward a book&apos;s average anonymously.</li>
          <li>You can change this later in Settings.</li>
        </ul>
      </Notice>
      <Button type="submit" busy={busy} busyLabel="Saving…">
        Continue
      </Button>
    </form>
  );
}
