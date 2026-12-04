// Display rules for D1 recommendation cards (spec 05 §4, UX D1).

/** "Because you like A, B and C" — up to 3 tag names, then "and N more" (D9, ruling B). */
export function becauseYouLike(tagNames: string[], shown = 3): string | null {
  const names = tagNames.filter(Boolean);
  if (names.length === 0) return null;
  const head = names.slice(0, shown);
  const rest = names.length - head.length;
  if (rest > 0) return `Because you like ${head.join(", ")} and ${rest} more`;
  if (head.length === 1) return `Because you like ${head[0]}`;
  return `Because you like ${head.slice(0, -1).join(", ")} and ${head[head.length - 1]}`;
}

/** Rating summary: book_rating_stats returns nulls below 3 ratings. Two decimals everywhere (owner, DISC-2–5). */
export function ratingSummary(stats?: {
  rating_count: number | null;
  rating_average: number | null;
}): string {
  if (!stats || stats.rating_count === null || stats.rating_average === null) {
    return "Fewer than 3 ratings";
  }
  const n = stats.rating_count;
  return `${Number(stats.rating_average).toFixed(2)} out of 5 · ${n} ratings`;
}

export function authorLine(authors: string[]): string {
  return authors.length > 0 ? authors.join(", ") : "Unknown author";
}

/** A single review's rating as text (UX §4.3: the number is always available as text). */
export function reviewRating(rating: number): string {
  return `Rated ${rating} out of 5`;
}

/** Review date, fixed to UTC so the server and browser render the same text. */
export function reviewDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}
