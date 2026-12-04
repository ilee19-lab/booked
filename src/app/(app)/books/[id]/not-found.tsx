import Link from "next/link";
import { EmptyState } from "@/components/ui/Status";

// D2 error state: book not found (UX §7).
export default function BookNotFound() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">Book not found</h1>
      <EmptyState title="We couldn't find that book">
        <Link href="/discover" className="text-accent underline">
          Back to Discover
        </Link>
      </EmptyState>
    </div>
  );
}
