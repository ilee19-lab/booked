// H2 Write review (POST-2) display rules.

export const REVIEW_PUBLISHED = "Review published";
export const ALREADY_REVIEWED = "You've already reviewed this book";

/** UX H2: shown while the text is empty, before publishing (REQ-POST-03). Provisional wording. */
export const RATING_ONLY_NOTICE =
  "Without text, your rating counts toward this book's rating but your review won't appear in the feed.";

/** Star input labels, announced per UX §4.3 ("3 of 5 stars"). */
export function starLabel(n: number): string {
  return `${n} of 5 stars`;
}
