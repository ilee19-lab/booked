import type { Metadata } from "next";
import { LogInForm } from "@/features/auth/components/LogInForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LogInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <h1 className="text-3xl font-semibold">Log in</h1>
      <LogInForm verified={params.verified === "1"} />
    </div>
  );
}
