"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Main navigation link: marked as the current page only when the URL is in its section. */
export function MainNavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`inline-flex min-h-11 items-center border-b-2 px-2 whitespace-nowrap sm:px-3 ${
        current ? "border-accent font-semibold" : "border-transparent"
      }`}
    >
      {children}
    </Link>
  );
}
