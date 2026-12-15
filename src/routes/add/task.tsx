import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AddPage, NeedsClient } from "@/components/board/add-page";
import { PageError } from "@/components/board/page-error";
import { TaskForm } from "@/components/board/task-form";
import { boardQueryOptions } from "@/lib/board-queries";
import { createTask } from "@/lib/board.functions";
import { emptyTaskForm, type TaskInput } from "@/lib/forms";

export const Route = createFileRoute("/add/task")({
  head: () => ({
    meta: [
      { title: "Add task — ClientDesk" },
      { name: "description", content: "Add a task to ClientDesk with its client, due date, priority and status." },
      { property: "og:title", content: "Add task — ClientDesk" },
      { property: "og:description", content: "Add a task to ClientDesk with its client, due date, priority and status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: AddTask,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function AddTask() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const create = useServerFn(createTask);
  const save = useMutation({
    mutationFn: (input: TaskInput) => create({ data: input }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success("Task added");
      await navigate({ to: "/" });
    },
    onError: () => toast.error("Could not save the task. Nothing was lost; please try again."),
  });

  return (
    <AddPage title="Add task" intro="A single task, added by hand.">
      {board.clients.length === 0 ? (
        <NeedsClient what="task" />
      ) : (
        <TaskForm
          clients={board.clients}
          initial={emptyTaskForm(board.clients[0]?.id ?? "")}
          submitLabel="Add task"
          busy={save.isPending}
          onSubmit={(input) => save.mutate(input)}
        />
      )}
    </AddPage>
  );
}
