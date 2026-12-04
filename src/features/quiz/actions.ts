"use server";

import { redirect } from "next/navigation";
import { DISCOVER } from "@/lib/routing";
import { getCurrentUser } from "@/lib/supabase/server";
import { quizSubmissionSchema } from "@/lib/validation";

export type SubmitQuizResult = { error: { code?: string; message?: string } };

/**
 * O3 submit (QUIZ-1): one submit_quiz call. The database validates every answer, saves them,
 * rebuilds preferences and recommendations, and sets onboarding_completed_at. On success the
 * reader goes to D1; on failure the raw code/message is returned for the client to place inline.
 */
export async function submitQuiz(
  optionIds: unknown,
): Promise<SubmitQuizResult> {
  const parsed = quizSubmissionSchema.safeParse(optionIds);
  if (!parsed.success) return { error: { message: "Invalid answers" } };

  const { supabase, user } = await getCurrentUser();
  if (!user) redirect("/login");

  const { error } = await supabase.rpc("submit_quiz", {
    p_option_ids: parsed.data,
  });
  if (error) return { error: { code: error.code, message: error.message } };
  redirect(DISCOVER); // F1: the quiz ends on D1 recommendations
}
