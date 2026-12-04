import { Skeleton } from "@/components/ui/Status";

// D2 loading state: skeleton with the cover's 2:3 space reserved (no layout shift).
export default function BookLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <p className="sr-only" role="status">
        Loading book
      </p>
      <div className="flex flex-col gap-6 sm:flex-row">
        <Skeleton className="aspect-[2/3] w-40 shrink-0 sm:w-48" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-5 w-1/4" />
          <Skeleton className="h-11 w-48" />
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
