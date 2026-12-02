import type { ReactNode } from "react";

export function FieldHint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-slate-500">{children}</p>;
}

export function FieldErrors({ errors }: { errors: readonly unknown[] }) {
  if (errors.length === 0) return null;

  return (
    <div aria-live="polite" className="space-y-1">
      {errors.map((error, index) => {
        const message =
          typeof error === "string"
            ? error
            : error instanceof Error
              ? error.message
              : typeof error === "object" && error !== null && "message" in error
                ? String(error.message)
                : String(error);

        return (
          <p key={`${message}-${index}`} className="text-xs font-medium text-red-600">
            {message}
          </p>
        );
      })}
    </div>
  );
}
