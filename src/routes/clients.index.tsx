import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ClientCard } from "@/components/board/client-card";
import { FollowUpDialog } from "@/components/board/follow-up-dialog";
import { PageError } from "@/components/board/page-error";
import { Button } from "@/components/ui/button";
import { useManage } from "@/hooks/use-manage";
import { clientHealth, isOpenTask, RECENT_DAYS, todayIn } from "@/lib/board";
import { draftClientProgress } from "@/lib/board.functions";
import { boardQueryOptions } from "@/lib/board-queries";
import { WORK_TIME_ZONE } from "@/lib/desk";

export const Route = createFileRoute("/clients/")({
  head: () => ({
    meta: [
      { title: "Clients — ClientDesk" },
      { name: "description", content: "Each client with their health, open tasks and pending payments." },
      { property: "og:title", content: "Clients — ClientDesk" },
      { property: "og:description", content: "Each client with their health, open tasks and pending payments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: ClientsPage,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function ClientsPage() {
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const { clients, tasks, payments, recentlyDone } = board;
  const today = todayIn(WORK_TIME_ZONE);
  const manage = useManage({ clients, today });

  const writeUpdate = useServerFn(draftClientProgress);
  const [updateId, setUpdateId] = useState<string | null>(null);
  const update = useMutation({ mutationFn: (id: string) => writeUpdate({ data: { id } }) });
  const updateClient = clients.find((c) => c.id === updateId);
  const startUpdate = (id: string) => {
    setUpdateId(id);
    update.mutate(id);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Clients</h1>
          <p className="mt-1 text-sm text-muted-foreground">Who you are working with, and how each one is doing.</p>
        </div>
        <Button asChild className="rounded-full">
          <Link to="/add/client">
            <Plus className="size-4" />
            Add client
          </Link>
        </Button>
      </div>

      {clients.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No clients yet 🌱
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => {
            const clientTasks = tasks.filter((t) => t.client_id === c.id && isOpenTask(t));
            const clientPayments = payments.filter((p) => p.client_id === c.id && p.status === "pending");
            return (
              <ClientCard
                key={c.id}
                client={c}
                health={clientHealth(clientTasks, clientPayments, today)}
                openTasks={clientTasks.length}
                pendingInr={clientPayments.reduce((sum, p) => sum + p.amount_inr, 0)}
                recentlyDone={recentlyDone.filter((t) => t.client_id === c.id).length}
                onClientUpdate={startUpdate}
                onEdit={manage.editClient}
                onDelete={manage.deleteClient}
              />
            );
          })}
        </ul>
      )}

      {manage.dialogs}
      <FollowUpDialog
        open={updateId !== null}
        onOpenChange={(open) => {
          if (!open) setUpdateId(null);
        }}
        title="Client update"
        copiedText="Update copied"
        subtitle={`Written from the tasks finished in the last ${RECENT_DAYS} days. Copy it into WhatsApp.`}
        client={updateClient ? { id: updateClient.id, name: updateClient.name } : null}
        loading={update.isPending}
        message={update.data?.ok ? update.data.message : null}
        error={
          update.data && !update.data.ok
            ? update.data.error
            : update.isError
              ? "The update could not be written. Please try again."
              : null
        }
        onRetry={() => {
          if (updateId !== null) update.mutate(updateId);
        }}
      />
    </div>
  );
}
