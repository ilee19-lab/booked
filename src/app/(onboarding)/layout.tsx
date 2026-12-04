// Onboarding area (UX §1.1): step header only, no app navigation. Single centered column.
export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="mx-auto w-full max-w-xl px-4 py-8">
      <p className="font-heading mb-4 text-xl font-semibold">Booked.</p>
      {children}
    </main>
  );
}
