import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

export const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 disabled:text-muted-foreground";

/** A labelled form field with its friendly error message (or a hint) underneath. */
export function Field({
  id,
  label,
  optional = false,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string | undefined;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      {error !== undefined ? (
        <p role="alert" className="text-xs font-medium text-overdue">
          {error}
        </p>
      ) : hint !== undefined ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** The Save / Cancel row at the bottom of a form. */
export function FormActions({
  submitLabel,
  busy,
  onCancel,
}: {
  submitLabel: string;
  busy: boolean;
  onCancel?: (() => void) | undefined;
}) {
  return (
    <div className="flex flex-wrap justify-end gap-2 pt-1">
      {onCancel !== undefined && (
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Cancel
        </button>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        {busy ? "Saving…" : submitLabel}
      </button>
    </div>
  );
}
