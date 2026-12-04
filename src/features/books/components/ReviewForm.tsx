"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { ErrorBanner, Notice } from "@/components/ui/Status";
import { publishReview } from "@/features/books/actions";
import { RATING_ONLY_NOTICE, starLabel } from "@/features/books/reviews";
import { fieldErrors, REVIEW_BODY_MAX, reviewSchema } from "@/lib/validation";

/**
 * H2 Write review (POST-2): star rating (required radio group, keyboard operable, each value
 * announced) → optional text with counter → rating-only notice while the text is empty → Publish.
 * Input is kept on failure; on success the action returns to D2.
 */
export function ReviewForm({ bookId }: { bookId: string }) {
  const [rating, setRating] = useState<number | null>(null);
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { bookId, rating: rating ?? undefined, body };
    const parsed = reviewSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setBusy(true);
    const result = await publishReview(input);
    setBusy(false);
    setErrors(result?.errors ?? {});
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-6"
    >
      {errors.form ? <ErrorBanner>{errors.form}</ErrorBanner> : null}
      <fieldset
        aria-describedby={errors.rating ? "rating-error" : undefined}
        className="flex flex-col gap-2"
      >
        <legend className="mb-2 font-medium">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                aria-label={starLabel(n)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`rounded-control peer-focus-visible:outline-focus flex size-11 items-center justify-center text-3xl peer-focus-visible:outline-3 ${
                  rating !== null && n <= rating ? "text-accent" : "text-muted"
                }`}
              >
                {rating !== null && n <= rating ? "★" : "☆"}
              </span>
            </label>
          ))}
        </div>
        <p className="text-sm" aria-live="polite">
          {rating ? starLabel(rating) : "No rating chosen"}
        </p>
        {errors.rating ? (
          <p id="rating-error" className="text-danger text-sm font-medium">
            {errors.rating}
          </p>
        ) : null}
      </fieldset>
      <TextArea
        label="Review (optional)"
        name="body"
        maxLength={REVIEW_BODY_MAX}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        error={errors.body}
      />
      {body.trim() === "" ? <Notice>{RATING_ONLY_NOTICE}</Notice> : null}
      <Button
        type="submit"
        busy={busy}
        busyLabel="Publishing…"
        className="self-start"
      >
        Publish
      </Button>
    </form>
  );
}
