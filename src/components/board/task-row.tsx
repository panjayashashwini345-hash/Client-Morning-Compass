import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/board/client-avatar";
import { PriorityChip } from "@/components/board/priority-chip";
import { RowMenu } from "@/components/board/row-menu";
import { formatDue, type Task } from "@/lib/board";
import { cn } from "@/lib/utils";

export function TaskRow({
  task,
  clientName,
  today,
  overdue = false,
  busy = false,
  onDone,
  onEdit,
  onDelete,
}: {
  task: Task;
  clientName: string;
  today: string;
  overdue?: boolean;
  busy?: boolean;
  /** Receives the task and the point on screen where the button sits. */
  onDone: (id: string, at: { x: number; y: number }) => void;
  /** With both given, the row gets its Edit / Delete menu. */
  onEdit?: ((task: Task) => void) | undefined;
  onDelete?: ((task: Task) => void) | undefined;
}) {
  const finished = task.status === "done";
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5">
      <ClientAvatar name={clientName} seed={task.client_id} />
      <div className="min-w-0">
        <p className={cn("text-sm font-medium text-foreground", finished && "text-muted-foreground line-through")}>{task.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span className="truncate">{clientName}</span>
          <span className={cn(overdue && "font-medium text-overdue")}>
            {finished && task.completed_on !== null
              ? `Done ${formatDue(task.completed_on, today)}`
              : formatDue(task.due_date, today)}
          </span>
          <PriorityChip priority={task.priority} />
          {task.status === "doing" && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-semibold text-accent-foreground">
              Doing
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {!finished && (
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 rounded-full"
          disabled={busy}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            onDone(task.id, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
          }}
          aria-label={`Mark done: ${task.title}`}
        >
          <Check className="size-4" />
          Done
        </Button>
        )}
        {onEdit !== undefined && onDelete !== undefined && (
          <RowMenu label={task.title} onEdit={() => onEdit(task)} onDelete={() => onDelete(task)} />
        )}
      </div>
    </li>
  );
}
