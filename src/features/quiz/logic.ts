// Pure quiz rules (spec 04 §4–5), shared by the O3 client and its unit tests.
// The database (submit_quiz) is the real gate; these rules only give early, friendly feedback.

import { GENERIC_ERROR } from "@/lib/errors";

export type QuizOption = { id: number; label: string };
export type QuizQuestion = {
  id: number;
  prompt: string;
  answerType: "single_choice" | "multi_choice";
  groupNo: number;
  minSelections: number;
  maxSelections: number | null;
  options: QuizOption[];
};
export type Selections = Record<number, number[]>;

export const GENRE_REQUIRED = "Choose at least one genre";
export const QUIZ_CHANGED =
  "Something changed in the quiz. Reload and try again.";
export const chooseUpTo = (n: number) => `Choose up to ${n}`;

/** Single choice allows exactly one answer; multiple choice is capped at the question's maximum. */
export function maxFor(q: QuizQuestion): number | null {
  return q.answerType === "single_choice" ? 1 : q.maxSelections;
}

export const isRequired = (q: QuizQuestion) => q.minSelections >= 1;

/** Questions split into ordered groups ("Group N of M"). Input must already be in group/position order. */
export function groupQuestions(questions: QuizQuestion[]): QuizQuestion[][] {
  const groups = new Map<number, QuizQuestion[]>();
  for (const q of questions) {
    const list = groups.get(q.groupNo) ?? [];
    list.push(q);
    groups.set(q.groupNo, list);
  }
  return [...groups.keys()].sort((a, b) => a - b).map((k) => groups.get(k)!);
}

/** Next selection after the reader picks or unpicks an option. Extra picks past the maximum are ignored. */
export function toggleOption(
  selections: Selections,
  q: QuizQuestion,
  optionId: number,
): Selections {
  const current = selections[q.id] ?? [];
  if (q.answerType === "single_choice") {
    return { ...selections, [q.id]: [optionId] };
  }
  if (current.includes(optionId)) {
    return { ...selections, [q.id]: current.filter((id) => id !== optionId) };
  }
  const max = maxFor(q);
  if (max !== null && current.length >= max) return selections;
  return { ...selections, [q.id]: [...current, optionId] };
}

/** True when a multi-choice question is full, so its unchecked boxes are disabled. */
export function atLimit(selections: Selections, q: QuizQuestion): boolean {
  const max = maxFor(q);
  return (
    q.answerType === "multi_choice" &&
    max !== null &&
    (selections[q.id]?.length ?? 0) >= max
  );
}

/**
 * Inline errors for one question's answer count. D8: the genre question is the only required one,
 * so a missing required answer uses the genre message.
 */
export function questionError(
  selections: Selections,
  q: QuizQuestion,
): string | undefined {
  const n = selections[q.id]?.length ?? 0;
  if (n < q.minSelections) return GENRE_REQUIRED;
  const max = maxFor(q);
  if (max !== null && n > max) return chooseUpTo(max);
  return undefined;
}

export function groupErrors(
  selections: Selections,
  group: QuizQuestion[],
): Record<number, string> {
  const out: Record<number, string> = {};
  for (const q of group) {
    const e = questionError(selections, q);
    if (e) out[q.id] = e;
  }
  return out;
}

/** Every chosen option id, in a stable order, for the single submit_quiz call. */
export function allOptionIds(selections: Selections): number[] {
  return Object.values(selections).flat();
}

export type QuizSubmitError = { questionId?: number; message: string };

/**
 * Maps a submit_quiz failure (22023) to where it belongs: a named question gets an inline error,
 * an unknown option means the quiz changed, anything else is a retryable banner.
 */
export function mapQuizError(
  error: { code?: string; message?: string },
  questions: QuizQuestion[],
  selections: Selections,
): QuizSubmitError {
  const message = error.message ?? "";
  if (error.code === "22023") {
    const match = /Question (\d+) has an invalid number of answers/.exec(
      message,
    );
    if (match) {
      const id = Number(match[1]);
      const q = questions.find((x) => x.id === id);
      if (!q) return { message: QUIZ_CHANGED };
      return {
        questionId: id,
        message: questionError(selections, q) ?? chooseUpTo(maxFor(q) ?? 1),
      };
    }
    if (message.includes("not valid")) return { message: QUIZ_CHANGED };
  }
  return { message: GENERIC_ERROR };
}
