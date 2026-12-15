import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/board/client-avatar";
import { RowMenu } from "@/components/board/row-menu";
import { formatDue, formatINR, isPaymentOverdue, PAYMENT_TYPE_LABELS, type Payment } from "@/lib/board";
import { cn } from "@/lib/utils";

export function PaymentRow({
  payment,
  clientName,
  today,
  busy = false,
  onReceived,
  onDraftFollowUp,
  onEdit,
  onDelete,
}: {
  payment: Payment;
  clientName: string;
  today: string;
  busy?: boolean;
  onReceived: (id: string) => void;
  /** Without it, the row offers no follow-up draft. */
  onDraftFollowUp?: ((id: string) => void) | undefined;
  /** With both given, the row gets its Edit / Delete menu. */
  onEdit?: ((payment: Payment) => void) | undefined;
  onDelete?: ((payment: Payment) => void) | undefined;
}) {
  const received = payment.status === "received";
  const overdue = isPaymentOverdue(payment, today);
  return (
    <li className="space-y-3 px-4 py-3.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3 sm:space-y-0">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <ClientAvatar name={clientName} seed={payment.client_id} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">
            {formatINR(payment.amount_inr)}
            <span className="font-normal text-muted-foreground">
              {payment.payment_type === null ? "" : ` · ${PAYMENT_TYPE_LABELS[payment.payment_type]}`} · {clientName}
            </span>
          </p>
          <p className={cn("mt-0.5 text-xs text-muted-foreground", overdue && "font-medium text-overdue")}>
            {received
              ? `Received ${formatDue(payment.received_on, today)}`
              : `${overdue ? "Overdue · due " : "Due "}${formatDue(payment.due_date, today)}`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {overdue && onDraftFollowUp !== undefined && (
          <Button
            variant="secondary"
            size="sm"
            className="rounded-full"
            onClick={() => onDraftFollowUp(payment.id)}
          >
            Draft follow-up
          </Button>
        )}
        {!received && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={busy}
            onClick={() => onReceived(payment.id)}
          >
            Mark received
          </Button>
        )}
        {onEdit !== undefined && onDelete !== undefined && (
          <RowMenu
            label={`${formatINR(payment.amount_inr)} from ${clientName}`}
            onEdit={() => onEdit(payment)}
            onDelete={() => onDelete(payment)}
          />
        )}
      </div>
    </li>
  );
}
