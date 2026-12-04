import type { Metadata } from "next";
import { StepHeader } from "@/components/ui/StepHeader";
import { PrivacyChoiceForm } from "@/features/profiles/components/PrivacyChoiceForm";
import { getOwnProfile } from "@/features/profiles/queries";

export const metadata: Metadata = { title: "Choose your privacy" };

// O2 (onboarding step 2). New profiles default to public in the database, so Public is preselected.
export default async function PrivacyChoicePage() {
  const profile = await getOwnProfile();
  return (
    <>
      <StepHeader
        step={2}
        title="Choose your privacy"
        backHref="/onboarding/profile"
      />
      <PrivacyChoiceForm initial={profile.visibility} />
    </>
  );
}
