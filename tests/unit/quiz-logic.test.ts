import { describe, expect, it } from "vitest";
import {
  GENRE_REQUIRED,
  QUIZ_CHANGED,
  allOptionIds,
  atLimit,
  groupErrors,
  groupQuestions,
  mapQuizError,
  toggleOption,
  type QuizQuestion,
} from "@/features/quiz/logic";
import { GENERIC_ERROR } from "@/lib/errors";

const genre: QuizQuestion = {
  id: 1,
  prompt: "Genres",
  answerType: "multi_choice",
  groupNo: 1,
  minSelections: 1,
  maxSelections: 3,
  options: [1, 2, 3, 4].map((id) => ({ id, label: `g${id}` })),
};
const pace: QuizQuestion = {
  id: 2,
  prompt: "Pace",
  answerType: "single_choice",
  groupNo: 2,
  minSelections: 0,
  maxSelections: 1,
  options: [10, 11].map((id) => ({ id, label: `p${id}` })),
};

describe("quiz client rules (spec 04 §5)", () => {
  it("groups questions in group order", () => {
    expect(groupQuestions([pace, genre]).map((g) => g[0].id)).toEqual([1, 2]);
  });

  it("caps multiple choice at the maximum and reports the limit", () => {
    let s = {};
    for (const id of [1, 2, 3, 4]) s = toggleOption(s, genre, id);
    expect(allOptionIds(s)).toEqual([1, 2, 3]);
    expect(atLimit(s, genre)).toBe(true);
    s = toggleOption(s, genre, 2);
    expect(atLimit(s, genre)).toBe(false);
  });

  it("single choice replaces the answer", () => {
    let s = toggleOption({}, pace, 10);
    s = toggleOption(s, pace, 11);
    expect(allOptionIds(s)).toEqual([11]);
  });

  it("blocks a group when the genre question is unanswered; optional questions can be skipped", () => {
    expect(groupErrors({}, [genre])).toEqual({ 1: GENRE_REQUIRED });
    expect(groupErrors({}, [pace])).toEqual({});
  });
});

describe("mapQuizError (spec 04 §5)", () => {
  const qs = [genre, pace];
  it("maps a named question to its inline error", () => {
    expect(
      mapQuizError(
        {
          code: "22023",
          message: "Question 1 has an invalid number of answers",
        },
        qs,
        {},
      ),
    ).toEqual({ questionId: 1, message: GENRE_REQUIRED });
  });
  it("maps invalid options to the quiz-changed message", () => {
    expect(
      mapQuizError(
        { code: "22023", message: "One or more answers are not valid" },
        qs,
        {},
      ),
    ).toEqual({ message: QUIZ_CHANGED });
  });
  it("maps anything else to the generic retryable error", () => {
    expect(mapQuizError({ code: "XX000", message: "boom" }, qs, {})).toEqual({
      message: GENERIC_ERROR,
    });
  });
});
