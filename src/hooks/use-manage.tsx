import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ClientForm } from "@/components/board/client-form";
import { PaymentForm } from "@/components/board/payment-form";
import { TaskForm } from "@/components/board/task-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatINR, type Client, type Payment, type Task } from "@/lib/board";
import {
  deleteClient,
  deletePayment,
  deleteTask,
  updateClient,
  updatePayment,
  updateTask,
} from "@/lib/board.functions";
import {
  clientToForm,
  paymentToForm,
  taskToForm,
  type ClientInput,
  type PaymentInput,
  type TaskInput,
} from "@/lib/forms";

type Editing =
  | { kind: "client"; client: Client }
  | { kind: "task"; task: Task }
  | { kind: "payment"; payment: Payment };

type Change =
  | { kind: "client"; id: string; input: ClientInput }
  | { kind: "task"; id: string; input: TaskInput }
  | { kind: "payment"; id: string; input: PaymentInput };

interface Deleting {
  kind: "client" | "task" | "payment";
  id: string;
  /** What is about to be deleted, in the user's words. */
  what: string;
}

/**
 * Edit and delete for clients, tasks and payments. A page passes the returned callbacks to its
 * rows and renders `dialogs` once; deleting always asks "Are you sure?" first.
 */
export function useManage({
  clients,
  today,
  onClientDeleted,
}: {
  clients: Pick<Client, "id" | "name">[];
  today: string;
  onClientDeleted?: () => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "this client";

  const saveClient = useServerFn(updateClient);
  const saveTask = useServerFn(updateTask);
  const savePayment = useServerFn(updatePayment);
  const save = useMutation({
    mutationFn: (change: Change) => {
      if (change.kind === "client") return saveClient({ data: { id: change.id, input: change.input } });
      if (change.kind === "task") return saveTask({ data: { id: change.id, input: change.input } });
      return savePayment({ data: { id: change.id, input: change.input } });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      setEditing(null);
      toast.success("Changes saved");
    },
    onError: () => toast.error("Could not save the changes. Please try again."),
  });

  const removeClient = useServerFn(deleteClient);
  const removeTask = useServerFn(deleteTask);
  const removePayment = useServerFn(deletePayment);
  const remove = useMutation({
    mutationFn: (target: Deleting) => {
      if (target.kind === "client") return removeClient({ data: { id: target.id } });
      if (target.kind === "task") return removeTask({ data: { id: target.id } });
      return removePayment({ data: { id: target.id } });
    },
    onSuccess: async (_result, target) => {
      setDeleting(null);
      toast.success(
        target.kind === "client" ? "Client deleted" : target.kind === "task" ? "Task deleted" : "Payment deleted",
      );
      if (target.kind === "client") onClientDeleted?.();
      await queryClient.invalidateQueries({ queryKey: ["board"] });
    },
    onError: () => toast.error("Could not delete it. Please try again."),
  });

  const cancel = () => setEditing(null);
  const dialogs = (
    <>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing?.kind === "client" ? "Edit client" : editing?.kind === "task" ? "Edit task" : "Edit payment"}
            </DialogTitle>
            <DialogDescription>Change what you need, then save.</DialogDescription>
          </DialogHeader>
          {editing?.kind === "client" && (
            <ClientForm
              key={editing.client.id}
              initial={clientToForm(editing.client)}
              submitLabel="Save changes"
              busy={save.isPending}
              onCancel={cancel}
              onSubmit={(input) => save.mutate({ kind: "client", id: editing.client.id, input })}
            />
          )}
          {editing?.kind === "task" && (
            <TaskForm
              key={editing.task.id}
              clients={clients}
              initial={taskToForm(editing.task)}
              submitLabel="Save changes"
              busy={save.isPending}
              onCancel={cancel}
              onSubmit={(input) => save.mutate({ kind: "task", id: editing.task.id, input })}
            />
          )}
          {editing?.kind === "payment" && (
            <PaymentForm
              key={editing.payment.id}
              clients={clients}
              initial={paymentToForm(editing.payment)}
              today={today}
              submitLabel="Save changes"
              busy={save.isPending}
              onCancel={cancel}
              onSubmit={(input) => save.mutate({ kind: "payment", id: editing.payment.id, input })}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.what} will be deleted for good. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending}
              className={buttonVariants({ variant: "destructive" })}
              onClick={(e) => {
                // Stay open until the delete has finished.
                e.preventDefault();
                if (deleting !== null) remove.mutate(deleting);
              }}
            >
              {remove.isPending ? "Deleting…" : "Yes, delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  return {
    dialogs,
    editClient: (client: Client) => setEditing({ kind: "client", client }),
    editTask: (task: Task) => setEditing({ kind: "task", task }),
    editPayment: (payment: Payment) => setEditing({ kind: "payment", payment }),
    deleteClient: (client: Client) =>
      setDeleting({
        kind: "client",
        id: client.id,
        what: `${client.name}, together with all of its tasks and payments,`,
      }),
    deleteTask: (task: Task) => setDeleting({ kind: "task", id: task.id, what: `The task "${task.title}"` }),
    deletePayment: (payment: Payment) =>
      setDeleting({
        kind: "payment",
        id: payment.id,
        what: `The ${formatINR(payment.amount_inr)} payment from ${clientName(payment.client_id)}`,
      }),
  };
}
