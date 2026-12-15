import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { ClientAvatar } from "@/components/board/client-avatar";
import { PageError } from "@/components/board/page-error";
import { PriorityChip } from "@/components/board/priority-chip";
import { RowMenu } from "@/components/board/row-menu";
import { Button } from "@/components/ui/button";
import { useManage } from "@/hooks/use-manage";
import { useTaskDone } from "@/hooks/use-task-done";
import { formatDue, isOpenTask, todayIn, type Priority } from "@/lib/board";
import { boardQueryOptions } from "@/lib/board-queries";
import { WORK_TIME_ZONE } from "@/lib/desk";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/board")({
  head: () => ({
    meta: [
      { title: "Board — ClientDesk" },
      { name: "description", content: "Every open task, sorted into Urgent, Soon and Later." },
      { property: "og:title", content: "Board — ClientDesk" },
      { property: "og:description", content: "Every open task, sorted into Urgent, Soon and Later." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: BoardPage,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

const columns: { priority: Priority; emptyText: string }[] = [
  { priority: "high", emptyText: "Nothing urgent 🌿" },
  { priority: "medium", emptyText: "Nothing coming up soon ☕" },
  { priority: "low", emptyText: "Nothing parked for later 🌤️" },
];

function BoardPage() {
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const { clients, tasks } = board;
  const today = todayIn(WORK_TIME_ZONE);
  const open = tasks.filter(isOpenTask);
  const manage = useManage({ clients, today });
  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown client";
  const { onDone, isBusy } = useTaskDone();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Board</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every open task, by how soon it needs you.</p>
      </div>

      {open.length === 0 ? (
        <div className="rounded-2xl bg-card px-6 py-12 text-center shadow-desk">
          <h2 className="text-2xl font-semibold text-foreground">The board is clear ☀️</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            No open tasks right now. Add one by hand or from a client message.
          </p>
          <Button asChild className="mt-6 rounded-full">
            <Link to="/add">Add a task</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-3 md:gap-4">
          {columns.map((column) => {
            const items = open.filter((t) => t.priority === column.priority);
            return (
              <section key={column.priority} aria-label={column.priority} className="space-y-3">
                <h2 className="flex items-center gap-2">
                  <PriorityChip priority={column.priority} className="px-2.5 py-1 font-sans text-xs" />
                  <span className="font-sans text-xs font-medium text-muted-foreground">{items.length}</span>
                </h2>
                {items.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">
                    {column.emptyText}
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {items.map((t) => {
                      const overdue = t.due_date !== null && t.due_date < today;
                      const name = clientName(t.client_id);
                      return (
                        <li key={t.id} className="space-y-3 rounded-2xl bg-card p-4 shadow-desk">
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                            <p className="text-sm font-medium text-foreground">
                              {t.title}
                              {t.status === "doing" && (
                                <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[0.7rem] font-semibold text-accent-foreground">
                                  Doing
                                </span>
                              )}
                            </p>
                            <RowMenu
                              label={t.title}
                              onEdit={() => manage.editTask(t)}
                              onDelete={() => manage.deleteTask(t)}
                            />
                          </div>
                          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                            <ClientAvatar name={name} seed={t.client_id} size="sm" />
                            <p className="min-w-0 text-xs text-muted-foreground">
                              <span className="block truncate">{name}</span>
                              <span className={cn(overdue && "font-medium text-overdue")}>
                                {overdue ? "Overdue · " : ""}
                                {formatDue(t.due_date, today)}
                              </span>
                            </p>
                            <Button
                              variant="outline"
                              size="sm"
                              className="shrink-0 rounded-full"
                              disabled={isBusy(t.id)}
                              aria-label={`Mark done: ${t.title}`}
                              onClick={(e) => {
                                const box = e.currentTarget.getBoundingClientRect();
                                onDone(t.id, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
                              }}
                            >
                              <Check className="size-4" />
                              Done
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
      {manage.dialogs}
    </div>
  );
}
