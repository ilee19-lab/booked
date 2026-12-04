import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StepHeader } from "@/components/ui/StepHeader";
import { ErrorBanner } from "@/components/ui/Status";
import { QuizForm } from "@/features/quiz/components/QuizForm";
import type { QuizQuestion } from "@/features/quiz/logic";
import { LOGIN } from "@/lib/routing";
import { getCurrentUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Reading quiz" };

// O3 (onboarding step 3). Active questions and options, ordered by group_no and position (spec 04 §4).
export default async function QuizPage() {
  const { supabase, user } = await getCurrentUser();
  if (!user) redirect(LOGIN);

  const { data, error } = await supabase
    .from("quiz_questions")
    .select(
      "id, prompt, answer_type, group_no, position, min_selections, max_selections, quiz_options(id, label, position)",
    )
    .eq("is_active", true)
    .order("group_no")
    .order("position")
    .order("position", { referencedTable: "quiz_options" });

  const questions: QuizQuestion[] = (data ?? []).map((q) => ({
    id: q.id,
    prompt: q.prompt,
    answerType: q.answer_type,
    groupNo: q.group_no,
    minSelections: q.min_selections,
    maxSelections: q.max_selections,
    options: q.quiz_options.map((o) => ({ id: o.id, label: o.label })),
  }));

  return (
    <>
      <StepHeader
        step={3}
        title="Your reading quiz"
        backHref="/onboarding/privacy"
      />
      {error || questions.length === 0 ? (
        <ErrorBanner>
          The quiz could not load. Refresh the page to try again.
        </ErrorBanner>
      ) : (
        <>
          <p className="text-muted mb-6">
            Answer a few questions so we can suggest books you&apos;ll enjoy.
          </p>
          <QuizForm questions={questions} />
        </>
      )}
    </>
  );
}
