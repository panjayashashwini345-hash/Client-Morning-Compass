import { keepPreviousData, useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BriefSection } from "@/components/board/brief-section";
import { BriefSummary } from "@/components/board/brief-summary";
import { DeskHeader } from "@/components/board/desk-header";
import { FollowUpDialog } from "@/components/board/follow-up-dialog";
import { MoneyStrip } from "@/components/board/money-strip";
import { PaymentRow } from "@/components/board/payment-row";
import { TaskRow } from "@/components/board/task-row";
import { TopThree, type TopThreeItem } from "@/components/board/top-three";
import { buildBrief, formatINR, moneyStrip, todayIn } from "@/lib/board";
import { boardQueryOptions, settingsQueryOptions } from "@/lib/board-queries";
import { draftFollowUp, getBriefSummary, getTopThree, markPaymentReceived } from "@/lib/board.functions";
import { greetingFor, hourIn, WORK_TIME_ZONE } from "@/lib/desk";
import { useManage } from "@/hooks/use-manage";
import { useTaskDone } from "@/hooks/use-task-done";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Morning Brief — ClientDesk" },
      {
        name: "description",
        content: "What is due today, what is overdue, what is coming up and which payments are owed.",
      },
      { property: "og:title", content: "Morning Brief — ClientDesk" },
      {
        property: "og:description",
        content: "What is due today, what is overdue, what is coming up and which payments are owed.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: MorningBrief,
  errorComponent: BoardError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function BoardError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-3xl rounded-2xl bg-card px-6 py-10 text-center shadow-desk">
      <h1 className="text-xl font-semibold text-foreground">The board did not load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Your data is safe. Please try again.</p>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

function MorningBrief() {
  const queryClient = useQueryClient();
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const { data: settings } = useSuspenseQuery(settingsQueryOptions());
  const { clients, tasks, payments } = board;
  const today = todayIn(WORK_TIME_ZONE);
  const manage = useManage({ clients, today });
  const brief = buildBrief(tasks, payments, today);
  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? "Unknown client";
  const nothing = tasks.length === 0 && payments.length === 0;

  // The summary is rewritten whenever the open work changes.
  const boardSignature = [today, ...tasks.map((t) => t.id), "|", ...payments.map((p) => p.id)].join(",");
  const summarise = useServerFn(getBriefSummary);
  const summary = useQuery({
    queryKey: ["brief-summary", boardSignature],
    queryFn: () => summarise(),
    enabled: !nothing,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });

  // The Top 3 is picked again whenever the open tasks change.
  const pickTop = useServerFn(getTopThree);
  const topThree = useQuery({
    queryKey: ["top-three", today, ...tasks.map((t) => t.id)],
    queryFn: () => pickTop(),
    enabled: tasks.length > 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });
  // A pick is shown only while its task is still open.
  const topItems: TopThreeItem[] = (topThree.data?.picks ?? []).flatMap((pick) => {
    const task = tasks.find((t) => t.id === pick.taskId);
    return task ? [{ task, clientName: clientName(task.client_id), reason: pick.reason }] : [];
  });
  const money = moneyStrip(payments, today);

  const refreshBoard = () => queryClient.invalidateQueries({ queryKey: ["board"] });
  const markReceived = useServerFn(markPaymentReceived);
  const writeFollowUp = useServerFn(draftFollowUp);
  const { onDone, isBusy: taskBusy } = useTaskDone();
  const paymentReceived = useMutation({
    mutationFn: (id: string) => markReceived({ data: { id } }),
    onSuccess: async () => {
      await refreshBoard();
      toast.success("Payment marked received");
    },
    onError: () => toast.error("Could not mark the payment received. Please try again."),
  });

  const [followUpId, setFollowUpId] = useState<string | null>(null);
  const followUp = useMutation({ mutationFn: (id: string) => writeFollowUp({ data: { id } }) });
  const followUpPayment = payments.find((p) => p.id === followUpId);
  const startFollowUp = (id: string) => {
    setFollowUpId(id);
    followUp.mutate(id);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <DeskHeader
        greeting={greetingFor(hourIn(WORK_TIME_ZONE))}
        name={settings?.owner_name ?? "there"}
        dateLabel={new Intl.DateTimeFormat("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        }).format(new Date(`${today}T00:00:00Z`))}
        dueToday={brief.dueToday.length}
        overdue={brief.overdue.length}
        pendingInr={brief.paymentsOwed.reduce((sum, p) => sum + p.amount_inr, 0)}
      />

      {nothing ? (
        <div className="rounded-2xl bg-card px-6 py-12 text-center shadow-desk">
          <h2 className="text-2xl font-semibold text-foreground">A clear desk ☀️</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {clients.length === 0
              ? "No clients yet. Add your first client, then their tasks and payments."
              : "No open tasks or payments. Add one by hand, or paste a client message and let ClientDesk read it."}
          </p>
          <Button asChild className="mt-6 rounded-full">
            {clients.length === 0 ? <Link to="/add/client">Add your first client</Link> : <Link to="/add">Add something</Link>}
          </Button>
        </div>
      ) : (
        <>
          {tasks.length > 0 && (
            <TopThree
              items={topItems}
              today={today}
              loading={topThree.isPending || (topThree.isFetching && topItems.length === 0)}
              error={topThree.data?.error ?? null}
              onRetry={() => void topThree.refetch()}
            />
          )}
          <MoneyStrip
            totalPending={money.totalPending}
            receivedThisMonth={board.receivedThisMonthInr}
            mostOverdue={money.mostOverdue}
            mostOverdueClient={money.mostOverdue ? clientName(money.mostOverdue.client_id) : ""}
            today={today}
          />
          <BriefSummary
            summary={summary.data?.summary ?? null}
            loading={summary.isPending || (summary.isFetching && !summary.data?.summary)}
            error={summary.data?.error ?? null}
            onRetry={() => void summary.refetch()}
          />
          <BriefSection title="Due Today" count={brief.dueToday.length} emptyText="Nothing due today ☕">
            {brief.dueToday.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                clientName={clientName(t.client_id)}
                today={today}
                busy={taskBusy(t.id)}
                onDone={onDone}
                onEdit={manage.editTask}
                onDelete={manage.deleteTask}
              />
            ))}
          </BriefSection>
          <BriefSection
            title="Overdue"
            tone="overdue"
            count={brief.overdue.length}
            emptyText="Nothing overdue. You're all caught up 🌿"
          >
            {brief.overdue.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                clientName={clientName(t.client_id)}
                today={today}
                overdue
                busy={taskBusy(t.id)}
                onDone={onDone}
                onEdit={manage.editTask}
                onDelete={manage.deleteTask}
              />
            ))}
          </BriefSection>
          <BriefSection
            title="Upcoming"
            count={brief.upcoming.length}
            emptyText="A quiet week ahead 🌤️"
          >
            {brief.upcoming.map((t) => (
              <TaskRow
                key={t.id}
                task={t}
                clientName={clientName(t.client_id)}
                today={today}
                busy={taskBusy(t.id)}
                onDone={onDone}
                onEdit={manage.editTask}
                onDelete={manage.deleteTask}
              />
            ))}
          </BriefSection>
          <BriefSection
            title="Payments Owed"
            count={brief.paymentsOwed.length}
            emptyText="No payments pending. All settled 🎉"
          >
            {brief.paymentsOwed.map((p) => (
              <PaymentRow
                key={p.id}
                payment={p}
                clientName={clientName(p.client_id)}
                today={today}
                busy={paymentReceived.isPending && paymentReceived.variables === p.id}
                onReceived={(id) => paymentReceived.mutate(id)}
                onDraftFollowUp={startFollowUp}
                onEdit={manage.editPayment}
                onDelete={manage.deletePayment}
              />
            ))}
          </BriefSection>
        </>
      )}

      {manage.dialogs}
      <FollowUpDialog
        open={followUpId !== null}
        onOpenChange={(open) => {
          if (!open) setFollowUpId(null);
        }}
        subtitle={
          followUpPayment
            ? `${formatINR(followUpPayment.amount_inr)} from ${clientName(followUpPayment.client_id)}. Copy it into WhatsApp.`
            : "Copy it into WhatsApp."
        }
        client={
          followUpPayment
            ? { id: followUpPayment.client_id, name: clientName(followUpPayment.client_id) }
            : null
        }
        loading={followUp.isPending}
        message={followUp.data?.ok ? followUp.data.message : null}
        error={
          followUp.data && !followUp.data.ok
            ? followUp.data.error
            : followUp.isError
              ? "The reminder could not be written. Please try again."
              : null
        }
        onRetry={() => {
          if (followUpId !== null) followUp.mutate(followUpId);
        }}
      />
    </div>
  );
}
