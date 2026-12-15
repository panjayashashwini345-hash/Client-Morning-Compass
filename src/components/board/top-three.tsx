import { Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ClientAvatar } from "@/components/board/client-avatar";
import { PriorityChip } from "@/components/board/priority-chip";
import { formatDue, type Task } from "@/lib/board";
import { cn } from "@/lib/utils";

export interface TopThreeItem {
  task: Task;
  clientName: string;
  reason: string;
}

/** The AI's pick of the three tasks that matter most today, each with its reason. */
export function TopThree({
  items,
  today,
  loading,
  error,
  onRetry,
}: {
  items: TopThreeItem[];
  today: string;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <section aria-label="Today's Top 3" aria-busy={loading} className="rounded-2xl bg-card p-5 shadow-desk">
      <div className="flex items-center gap-2">
        <Target className="size-4 text-primary" aria-hidden />
        <h2 className="text-lg font-semibold text-foreground">Today's Top 3</h2>
        <span className="text-xs font-medium text-muted-foreground">picked by AI</span>
      </div>
      {items.length > 0 ? (
        <ol className="mt-4 space-y-4">
          {items.map((item, i) => {
            const late = item.task.due_date !== null && item.task.due_date < today;
            return (
              <li key={item.task.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{item.task.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground" data-testid="top-three-reason">
                    {item.reason}
                  </p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <ClientAvatar name={item.clientName} seed={item.task.client_id} size="sm" />
                    <span className="truncate">{item.clientName}</span>
                    <span className={cn(late && "font-medium text-overdue")}>
                      {formatDue(item.task.due_date, today)}
                    </span>
                    <PriorityChip priority={item.task.priority} />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : loading ? (
        <div className="mt-4 space-y-3" role="status" aria-label="Picking today's top 3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-11/12" />
          <Skeleton className="h-10 w-4/5" />
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">{error ?? "The top 3 could not be picked."}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
