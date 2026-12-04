"use client";

import Image from "next/image";
import { useState } from "react";
import { PlaceholderCover } from "@/components/books/PlaceholderCover";
import { coverImageUrl } from "@/components/books/cover";

// Book cover (UX §4.1; D10 narrowed, migration 13). Shows the Open Library cover when the book has one, and
// the typographic placeholder otherwise or if the image cannot be loaded (UX: "must fall back to the
// placeholder"). Same 2:3 frame either way, so the layout never shifts. Decorative: the title and author
// are always shown as text beside it, so the image has empty alt text (UX §4.2 accessibility).

export function BookCover({
  coverId,
  seed,
  title,
  author,
  sizes,
}: {
  coverId: number | null;
  seed: string;
  title: string;
  author?: string;
  /** Rendered width hint for responsive images, e.g. "192px". */
  sizes: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = coverImageUrl(coverId);

  if (!src || failed)
    return <PlaceholderCover seed={seed} title={title} author={author} />;

  return (
    <div className="rounded-cover bg-surface-alt relative aspect-[2/3] w-full overflow-hidden">
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        className="object-cover"
        data-testid="book-cover"
        onError={() => setFailed(true)}
        // An image can fail before React attaches onError (server-rendered HTML loads first), so check once
        // when the element mounts: a finished image with no pixels is a failed one.
        ref={(img) => {
          if (img && img.complete && img.naturalWidth === 0) setFailed(true);
        }}
      />
    </div>
  );
}
