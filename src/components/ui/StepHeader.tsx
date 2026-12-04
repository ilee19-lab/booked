import Link from "next/link";

// Onboarding step header (UX §4.8): step label, progress, Back.
export function StepHeader({
  step,
  total = 3,
  title,
  backHref,
}: {
  step: number;
  total?: number;
  title: string;
  backHref?: string;
}) {
  return (
    <header className="mb-6 flex flex-col gap-3">
      <div className="flex min-h-11 items-center justify-between">
        {backHref ? (
          <Link
            href={backHref}
            className="text-accent underline-offset-4 hover:underline"
          >
            ← Back
          </Link>
        ) : (
          <span />
        )}
        <p className="text-muted text-sm">
          Step {step} of {total}
        </p>
      </div>
      <progress
        className="[&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-surface-alt [&::-webkit-progress-value]:bg-accent h-2 w-full overflow-hidden rounded-full"
        max={total}
        value={step}
        aria-label={`Step ${step} of ${total}`}
      />
      <h1 className="text-3xl font-semibold">{title}</h1>
    </header>
  );
}
