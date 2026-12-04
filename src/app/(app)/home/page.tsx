import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/Status";
import { FeedList } from "@/features/feed/components/FeedList";
import { getFeedPage } from "@/features/feed/queries";
import { getOwnProfile } from "@/features/profiles/queries";

export const metadata: Metadata = { title: "Home" };

// H1 Home feed (FEED-1): every visible review with text and reading update, newest first, no
// following filter. The Post action (POST-1) is deferred; reviews are written from a book page.
export default async function HomePage() {
  const [me, page] = await Promise.all([getOwnProfile(), getFeedPage(null)]);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-semibold">Home</h1>
      {page.items.length === 0 ? (
        <EmptyState title="Nothing here yet">
          When readers post reviews and reading updates, they appear here.{" "}
          <Link href="/discover" className="text-accent underline">
            Find a book on Discover
          </Link>
        </EmptyState>
      ) : (
        <FeedList
          initialItems={page.items}
          initialNext={page.next}
          myUsername={me.username}
        />
      )}
    </div>
  );
}
