"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/Status";
import { submitQuiz } from "@/features/quiz/actions";
import {
  allOptionIds,
  atLimit,
  chooseUpTo,
  groupErrors,
  groupQuestions,
  isRequired,
  mapQuizError,
  maxFor,
  toggleOption,
  type QuizQuestion,
  type Selections,
} from "@/features/quiz/logic";

/**
 * O3 Reading quiz (QUIZ-1). Default for visual review #6: one group per view on every size.
 * Answers live in client state across groups until Submit (spec 04 §4); Back keeps them.
 */
export function QuizForm({ questions }: { questions: QuizQuestion[] }) {
  const groups = groupQuestions(questions);
  const [groupIndex, setGroupIndex] = useState(0);
  const [selections, setSelections] = useState<Selections>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const group = groups[groupIndex] ?? [];
  const isLast = groupIndex === groups.length - 1;

  // Move focus to the group heading when the group changes, so keyboard and screen reader users
  // start at the new questions (not on the very first render).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [groupIndex]);

  function pick(q: QuizQuestion, optionId: number) {
    setSelections((s) => toggleOption(s, q, optionId));
    setErrors((e) => {
      const next = { ...e };
      delete next[q.id];
      return next;
    });
  }

  function goTo(index: number) {
    setErrors({});
    setGroupIndex(index);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = groupErrors(selections, group);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    if (!isLast) {
      goTo(groupIndex + 1);
      return;
    }
    setBusy(true);
    setBanner(null);
    // On success the action redirects to Discover, so this only returns on failure.
    const result = await submitQuiz(allOptionIds(selections));
    setBusy(false);
    if (!result?.error) return;
    const mapped = mapQuizError(result.error, questions, selections);
    if (mapped.questionId !== undefined) {
      const target = groups.findIndex((g) =>
        g.some((q) => q.id === mapped.questionId),
      );
      if (target >= 0) setGroupIndex(target);
      setErrors({ [mapped.questionId]: mapped.message });
    } else {
      setBanner(mapped.message);
    }
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-6"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-muted text-sm font-medium"
        aria-live="polite"
      >
        Group {groupIndex + 1} of {groups.length}
      </h2>
      {banner ? (
        <ErrorBanner
          action={
            <Button type="submit" variant="secondary" busy={busy}>
              Retry
            </Button>
          }
        >
          {banner}
        </ErrorBanner>
      ) : null}

      {group.map((q) => {
        const max = maxFor(q);
        const full = atLimit(selections, q);
        const chosen = selections[q.id] ?? [];
        const error = errors[q.id];
        const errorId = `q${q.id}-error`;
        const limitId = `q${q.id}-limit`;
        return (
          <fieldset
            key={q.id}
            className="rounded-card border-border flex flex-col gap-3 border px-4 py-4"
            aria-describedby={[limitId, error ? errorId : ""]
              .filter(Boolean)
              .join(" ")}
          >
            <legend className="px-1 text-lg font-semibold">{q.prompt}</legend>
            <p id={limitId} className="text-muted text-sm">
              {isRequired(q) ? "Required" : "Optional"}
              {q.answerType === "multi_choice" && max !== null
                ? ` · ${chooseUpTo(max)}`
                : ""}
            </p>
            {q.answerType === "multi_choice" && full ? (
              <p role="status" className="text-sm font-medium">
                You&apos;ve chosen {max}. Uncheck one to change your choice.
              </p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((o) => {
                const checked = chosen.includes(o.id);
                const disabled = !checked && full;
                return (
                  <label
                    key={o.id}
                    className={`rounded-control flex min-h-11 items-center gap-3 border px-3 py-2 ${
                      checked ? "border-accent bg-surface-alt" : "border-border"
                    } ${disabled ? "opacity-60" : "cursor-pointer"}`}
                  >
                    <input
                      type={
                        q.answerType === "single_choice" ? "radio" : "checkbox"
                      }
                      name={`q${q.id}`}
                      value={o.id}
                      checked={checked}
                      disabled={disabled}
                      onChange={() => pick(q, o.id)}
                      className="accent-accent size-5"
                    />
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </div>
            {error ? (
              <p
                id={errorId}
                role="alert"
                className="text-danger text-sm font-medium"
              >
                {error}
              </p>
            ) : null}
          </fieldset>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {groupIndex > 0 ? (
          <Button
            variant="secondary"
            onClick={() => goTo(groupIndex - 1)}
            disabled={busy}
          >
            Back
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="submit"
          busy={busy}
          busyLabel="Preparing your recommendations…"
        >
          {isLast ? "Submit" : "Continue"}
        </Button>
      </div>
    </form>
  );
}
