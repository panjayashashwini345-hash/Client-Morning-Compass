import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function BriefSection({
  title,
  count,
  tone = "default",
  emptyText,
  children,
}: {
  title: string;
  count: number;
  tone?: "default" | "overdue";
  emptyText: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            tone === "overdue" && count > 0
              ? "bg-urgent-soft text-urgent"
              : "bg-muted text-muted-foreground",
          )}
        >
          {count}
        </span>
      </div>
      {count === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-card shadow-desk">
          {children}
        </ul>
      )}
    </section>
  );
}
