"use server";

import { GENERIC_ERROR } from "@/lib/errors";
import { feedCursorSchema } from "@/lib/validation";
import { getFeedPage } from "./queries";
import type { FeedPage } from "./types";

/** H1 Load more (FEED-1): the next page after the given cursor. */
export async function loadMoreFeed(
  cursor: unknown,
): Promise<FeedPage | { error: string }> {
  const parsed = feedCursorSchema.safeParse(cursor);
  if (!parsed.success) return { error: GENERIC_ERROR };
  try {
    return await getFeedPage(parsed.data);
  } catch {
    return { error: GENERIC_ERROR };
  }
}
