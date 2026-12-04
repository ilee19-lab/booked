import type { ReactNode } from "react";

// Feedback components (UX §4.9). Text is always present, so status never relies on color alone.

export function ErrorBanner({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="rounded-control border-danger bg-danger-bg text-danger flex flex-wrap items-center justify-between gap-3 border px-4 py-3"
    >
      <p className="font-medium">{children}</p>
      {action}
    </div>
  );
}

export function Notice({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-control border-border bg-surface-alt border px-4 py-3">
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className="text-text text-sm">{children}</div>
    </div>
  );
}

export function SuccessMessage({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="rounded-control border-success bg-success-bg text-success border px-4 py-3 font-medium"
    >
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-card border-border border border-dashed px-6 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children ? <div className="text-muted mt-2">{children}</div> : null}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-control bg-surface-alt animate-pulse ${className}`}
    />
  );
}
