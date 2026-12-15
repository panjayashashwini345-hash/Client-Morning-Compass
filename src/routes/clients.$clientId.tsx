import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { BriefSection } from "@/components/board/brief-section";
import { ClientAvatar } from "@/components/board/client-avatar";
import { HealthBadge } from "@/components/board/client-card";
import { PageError } from "@/components/board/page-error";
import { PaymentRow } from "@/components/board/payment-row";
import { RowMenu } from "@/components/board/row-menu";
import { TaskRow } from "@/components/board/task-row";
import { Button } from "@/components/ui/button";
import { useManage } from "@/hooks/use-manage";
import { useTaskDone } from "@/hooks/use-task-done";
import { BUSINESS_TYPE_LABELS, clientHealth, formatINR, isOpenTask, todayIn } from "@/lib/board";
import { clientDetailQueryOptions } from "@/lib/board-queries";
import { markPaymentReceived } from "@/lib/board.functions";
import { formatWhatsapp, WORK_TIME_ZONE } from "@/lib/desk";

export const Route = createFileRoute("/clients/$clientId")({
  head: () => ({
    meta: [
      { title: "Client — ClientDesk" },
      { name: "description", content: "One client's details, tasks and payments in ClientDesk." },
      { property: "og:title", content: "Client — ClientDesk" },
      { property: "og:description", content: "One client's details, tasks and payments in ClientDesk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(clientDetailQueryOptions(params.clientId));
  },
  component: ClientPage,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function BackToClients() {
  return (
    <Link to="/clients" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" />
      Clients
    </Link>
  );
}

function ClientPage() {
  const { clientId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: detail } = useSuspenseQuery(clientDetailQueryOptions(clientId));
  const today = todayIn(WORK_TIME_ZONE);
  const manage = useManage({
    clients: detail ? [detail.client] : [],
    today,
    onClientDeleted: () => void navigate({ to: "/clients" }),
  });
  const { onDone, isBusy } = useTaskDone();
  const markReceived = useServerFn(markPaymentReceived);
  const paymentReceived = useMutation({
    mutationFn: (id: string) => markReceived({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success("Payment marked received");
    },
    onError: () => toast.error("Could not mark the payment received. Please try again."),
  });

  if (detail === null) {
    return (
      <div className="space-y-4">
        <BackToClients />
        <div className="rounded-2xl bg-card px-6 py-10 text-center shadow-desk">
          <h1 className="text-xl font-semibold text-foreground">This client is no longer here</h1>
          <p className="mt-2 text-sm text-muted-foreground">It may have been deleted.</p>
        </div>
      </div>
    );
  }

  const { client, payments } = detail;
  // Open work first, finished work after it.
  const tasks = [...detail.tasks.filter(isOpenTask), ...detail.tasks.filter((t) => !isOpenTask(t))];
  const facts: [string, string | null][] = [
    ["Business type", client.business_type === null ? null : BUSINESS_TYPE_LABELS[client.business_type]],
    ["Contact person", client.contact_person],
    ["WhatsApp", client.whatsapp === null ? null : formatWhatsapp(client.whatsapp)],
    ["Email", client.email],
    ["Project", client.project_name],
    ["Total project value", client.project_value_inr === null ? null : formatINR(client.project_value_inr)],
    ["Notes", client.notes],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <BackToClients />
      <section aria-label="Client details" className="space-y-5 rounded-2xl bg-card p-5 shadow-desk sm:p-6">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <ClientAvatar name={client.name} seed={client.id} size="lg" />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold text-foreground sm:text-3xl">{client.name}</h1>
            <div className="mt-1">
              <HealthBadge health={clientHealth(detail.tasks, payments, today)} />
            </div>
          </div>
          <RowMenu
            label={client.name}
            onEdit={() => manage.editClient(client)}
            onDelete={() => manage.deleteClient(client)}
          />
        </div>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className={label === "Notes" ? "sm:col-span-2" : undefined}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="text-sm whitespace-pre-wrap text-foreground">{value ?? "—"}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm" className="rounded-full">
            <Link to="/add/task">Add task</Link>
          </Button>
          <Button asChild variant="secondary" size="sm" className="rounded-full">
            <Link to="/add/payment">Add payment</Link>
          </Button>
        </div>
      </section>

      <BriefSection title="Tasks" count={tasks.length} emptyText="No tasks for this client yet 🌱">
        {tasks.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            clientName={client.name}
            today={today}
            overdue={isOpenTask(t) && t.due_date !== null && t.due_date < today}
            busy={isBusy(t.id)}
            onDone={onDone}
            onEdit={manage.editTask}
            onDelete={manage.deleteTask}
          />
        ))}
      </BriefSection>

      <BriefSection title="Payments" count={payments.length} emptyText="No payments for this client yet 🌱">
        {payments.map((p) => (
          <PaymentRow
            key={p.id}
            payment={p}
            clientName={client.name}
            today={today}
            busy={paymentReceived.isPending && paymentReceived.variables === p.id}
            onReceived={(id) => paymentReceived.mutate(id)}
            onEdit={manage.editPayment}
            onDelete={manage.deletePayment}
          />
        ))}
      </BriefSection>

      {manage.dialogs}
    </div>
  );
}
