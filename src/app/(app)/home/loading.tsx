import { Skeleton } from "@/components/ui/Status";

// H1 loading state: skeleton cards (UX §7).
export default function HomeLoading() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your feed
      </p>
      <Skeleton className="h-9 w-32" />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-36 w-full" />
      ))}
    </div>
  );
}
