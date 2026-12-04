import type { Metadata } from "next";
import { StepHeader } from "@/components/ui/StepHeader";
import { ProfileSetupForm } from "@/features/profiles/components/ProfileSetupForm";
import { getOwnProfile } from "@/features/profiles/queries";

export const metadata: Metadata = { title: "Set up your profile" };

// O1 (onboarding step 1). Pre-filled from the saved profile, so a reader who left mid-onboarding resumes here.
export default async function ProfileSetupPage() {
  const profile = await getOwnProfile();
  return (
    <>
      <StepHeader step={1} title="Set up your profile" />
      <p className="text-muted mb-6">
        You&apos;re <strong className="text-text">@{profile.username}</strong>.
        Tell other readers a little about yourself.
      </p>
      <ProfileSetupForm
        initial={{ display_name: profile.display_name, bio: profile.bio }}
      />
    </>
  );
}
