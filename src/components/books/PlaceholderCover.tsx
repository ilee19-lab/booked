// Placeholder cover (UX §4.2): used for every book until D10, and as the permanent fallback.
// Typographic, 2:3, background derived deterministically from the book so it always looks the same.
// Decorative: the card already shows the title as text, so it is hidden from assistive technology.

const PALETTE = [
  ["#7a2e10", "#f7e7dc"],
  ["#1f4e5f", "#e1f0f4"],
  ["#4b3a6b", "#ece6f6"],
  ["#2f5d34", "#e4f1e5"],
  ["#6b2a3d", "#f6e3e8"],
  ["#5a4a12", "#f4eed8"],
] as const;

export function coverColors(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++)
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export function PlaceholderCover({
  seed,
  title,
  author,
}: {
  seed: string;
  title: string;
  author?: string;
}) {
  const [bg, fg] = coverColors(seed);
  return (
    <div
      aria-hidden="true"
      className="rounded-cover flex aspect-[2/3] w-full flex-col justify-between overflow-hidden p-3"
      style={{ backgroundColor: bg, color: fg }}
    >
      <p className="font-heading line-clamp-5 text-base leading-snug font-semibold">
        {title}
      </p>
      {author ? (
        <p className="line-clamp-2 text-xs opacity-90">{author}</p>
      ) : null}
    </div>
  );
}
