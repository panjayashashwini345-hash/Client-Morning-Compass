import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AddPage, NeedsClient } from "@/components/board/add-page";
import { PageError } from "@/components/board/page-error";
import { PaymentForm } from "@/components/board/payment-form";
import { todayIn } from "@/lib/board";
import { boardQueryOptions } from "@/lib/board-queries";
import { createPayment } from "@/lib/board.functions";
import { WORK_TIME_ZONE } from "@/lib/desk";
import { emptyPaymentForm, type PaymentInput } from "@/lib/forms";

export const Route = createFileRoute("/add/payment")({
  head: () => ({
    meta: [
      { title: "Add payment — ClientDesk" },
      { name: "description", content: "Add a payment to ClientDesk with its client, amount, type and status." },
      { property: "og:title", content: "Add payment — ClientDesk" },
      { property: "og:description", content: "Add a payment to ClientDesk with its client, amount, type and status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: AddPayment,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function AddPayment() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const create = useServerFn(createPayment);
  const save = useMutation({
    mutationFn: (input: PaymentInput) => create({ data: input }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success("Payment added");
      await navigate({ to: "/" });
    },
    onError: () => toast.error("Could not save the payment. Nothing was lost; please try again."),
  });

  return (
    <AddPage title="Add payment" intro="Money a client owes you, or has already paid.">
      {board.clients.length === 0 ? (
        <NeedsClient what="payment" />
      ) : (
        <PaymentForm
          clients={board.clients}
          initial={emptyPaymentForm(board.clients[0]?.id ?? "")}
          today={todayIn(WORK_TIME_ZONE)}
          submitLabel="Add payment"
          busy={save.isPending}
          onSubmit={(input) => save.mutate(input)}
        />
      )}
    </AddPage>
  );
}
