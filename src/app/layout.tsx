import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Booked.", template: "%s · Booked." },
  description: "Social book discovery",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-surface text-text min-h-screen">
        {/* Skip link on every page (UX §1.3) */}
        <a
          href="#main"
          className="focus:rounded-control focus:bg-surface sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
