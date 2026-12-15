import type { Priority } from "@/lib/board";
import { priorityChip, type ChipTone } from "@/lib/desk";
import { cn } from "@/lib/utils";

const toneClass: Record<ChipTone, string> = {
  urgent: "bg-urgent-soft text-urgent",
  soon: "bg-soon-soft text-soon",
  later: "bg-muted text-muted-foreground",
};

export function PriorityChip({ priority, className }: { priority: Priority; className?: string }) {
  const chip = priorityChip[priority];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[0.7rem] font-semibold",
        toneClass[chip.tone],
        className,
      )}
    >
      {chip.label}
    </span>
  );
}
