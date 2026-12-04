// Open Library cover URLs (D10, narrowed to the verified seed books; migration 13).
// SDD §9.1: books store only the cover ID; the URL is built when the page renders. The large size is the
// source because Next.js image handling resizes it on the server to the width each screen needs, so
// readers only download the small copy, and never from Open Library directly (next.config.ts).

export const COVER_HOST = "https://covers.openlibrary.org";

/** Source URL for a cover ID, or null when the book has no usable cover (the placeholder is shown). */
export function coverImageUrl(
  coverId: number | null | undefined,
): string | null {
  if (
    typeof coverId !== "number" ||
    !Number.isSafeInteger(coverId) ||
    coverId <= 0
  )
    return null;
  return `${COVER_HOST}/b/id/${coverId}-L.jpg`;
}
