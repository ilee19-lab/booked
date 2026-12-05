import Link from "next/link";
import { BookCover } from "@/components/books/BookCover";

// G1 Landing (UX §5): static only. No data request and no guest table access (D17).
// The example books are illustrative and are not links to app data. Their cover IDs are written here (owner
// decision, 4 Dec 2026) and match the owner-verified seed values (docs/testing/D10-SEED-COVER-CHECK.md), so real
// covers show without reading the database; the placeholder still appears if an image fails.
const EXAMPLES = [
  { title: "The Hobbit", author: "J.R.R. Tolkien", coverId: 14627509 },
  { title: "Project Hail Mary", author: "Andy Weir", coverId: 11200092 },
  { title: "Pride and Prejudice", author: "Jane Austen", coverId: 14348537 },
  {
    title: "The Thursday Murder Club",
    author: "Richard Osman",
    coverId: 10201431,
  },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col items-start gap-5 py-6">
        <h1 className="text-4xl font-semibold sm:text-5xl">
          Find your next favorite book with readers like you.
        </h1>
        <p className="text-muted max-w-2xl text-lg">
          Take a short reading quiz, get recommendations that explain why they
          fit, and see what other readers think.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/signup"
            className="rounded-control bg-accent text-accent-contrast hover:bg-accent-hover inline-flex min-h-11 items-center px-5 font-medium"
          >
            Sign up
          </Link>
          <Link
            href="/login"
            className="rounded-control border-border hover:bg-surface-alt inline-flex min-h-11 items-center border px-5 font-medium"
          >
            Log in
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="examples-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="examples-heading" className="text-2xl font-semibold">
          Recommendations that tell you why
        </h2>
        <p className="text-muted">
          Example only. Your picks come from your quiz answers.
        </p>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {EXAMPLES.map((b) => (
            <li key={b.title} className="flex flex-col gap-2">
              <BookCover
                coverId={b.coverId}
                seed={b.title}
                title={b.title}
                author={b.author}
                sizes="(min-width: 640px) 25vw, 45vw"
              />
              <p className="font-semibold">{b.title}</p>
              <p className="text-muted text-sm">{b.author}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-border text-muted border-t pt-6 text-sm">
        Booked. · A social book discovery project
      </footer>
    </div>
  );
}
