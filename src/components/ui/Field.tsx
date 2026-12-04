"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

// Form fields with a visible label, helper text, an inline error linked by aria-describedby,
// and an optional character counter (UX §4.7).

type Common = {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Extra live status under the field, e.g. the username availability state. */
  status?: ReactNode;
  maxLength?: number;
  value?: string;
};

function describedBy(...ids: unknown[]) {
  const list = ids
    .filter((v): v is string => typeof v === "string" && v !== "")
    .join(" ");
  return list || undefined;
}

function Counter({
  id,
  length,
  max,
}: {
  id: string;
  length: number;
  max: number;
}) {
  return (
    <p id={id} className="text-muted text-sm">
      {length} / {max}
    </p>
  );
}

const inputClass =
  "w-full rounded-control border bg-surface px-3 py-2 text-base text-text placeholder:text-muted";

export function TextField({
  label,
  hint,
  error,
  status,
  maxLength,
  value,
  className = "",
  ...rest
}: Common & Omit<InputHTMLAttributes<HTMLInputElement>, "value">) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const statusId = `${id}-status`;
  const counterId = `${id}-counter`;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(
          hint && hintId,
          status && statusId,
          error && errorId,
          maxLength !== undefined && counterId,
        )}
        className={`${inputClass} ${error ? "border-danger" : "border-border"}`}
        {...rest}
      />
      {status ? (
        <div id={statusId} aria-live="polite" className="text-sm">
          {status}
        </div>
      ) : null}
      {error ? (
        <p id={errorId} className="text-danger text-sm font-medium">
          {error}
        </p>
      ) : null}
      {maxLength !== undefined ? (
        <Counter id={counterId} length={value?.length ?? 0} max={maxLength} />
      ) : null}
    </div>
  );
}

export function TextArea({
  label,
  hint,
  error,
  maxLength,
  value,
  className = "",
  ...rest
}: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value">) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const counterId = `${id}-counter`;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
      <textarea
        id={id}
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(
          hint && hintId,
          error && errorId,
          maxLength !== undefined && counterId,
        )}
        className={`${inputClass} min-h-28 ${error ? "border-danger" : "border-border"}`}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="text-danger text-sm font-medium">
          {error}
        </p>
      ) : null}
      {maxLength !== undefined ? (
        <Counter id={counterId} length={value?.length ?? 0} max={maxLength} />
      ) : null}
    </div>
  );
}

export function Checkbox({
  label,
  error,
  className = "",
  ...rest
}: {
  label: ReactNode;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="accent-accent mt-1 size-5"
          {...rest}
        />
        <label htmlFor={id}>{label}</label>
      </div>
      {error ? (
        <p id={errorId} className="text-danger text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
