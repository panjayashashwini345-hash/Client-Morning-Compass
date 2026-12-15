import type { ReactNode } from "react";
import { ClientAvatar } from "@/components/board/client-avatar";
import { daysBetween, formatINR, type Payment } from "@/lib/board";

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl bg-card px-4 py-3.5 shadow-desk">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 min-w-0">{children}</dd>
    </div>
  );
}

/** The three money numbers on the Today page. */
export function MoneyStrip({
  totalPending,
  receivedThisMonth,
  mostOverdue,
  mostOverdueClient,
  today,
}: {
  totalPending: number;
  receivedThisMonth: number;
  mostOverdue: Payment | null;
  mostOverdueClient: string;
  today: string;
}) {
  const daysLate = mostOverdue?.due_date ? daysBetween(mostOverdue.due_date, today) : 0;
  return (
    <section aria-label="Money">
      <dl className="grid gap-3 sm:grid-cols-3">
        <Tile label="Total pending">
          <span className="text-xl font-semibold text-foreground">{formatINR(totalPending)}</span>
        </Tile>
        <Tile label="Received this month">
          <span className="text-xl font-semibold text-ok">{formatINR(receivedThisMonth)}</span>
        </Tile>
        <Tile label="Most overdue payment">
          {mostOverdue === null ? (
            <span className="text-sm text-muted-foreground">Nothing overdue 🌿</span>
          ) : (
            <>
              <span className="text-xl font-semibold text-overdue">{formatINR(mostOverdue.amount_inr)}</span>
              <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                <ClientAvatar name={mostOverdueClient} seed={mostOverdue.client_id} size="sm" />
                <span className="truncate">
                  {mostOverdueClient} · {daysLate} {daysLate === 1 ? "day" : "days"} late
                </span>
              </span>
            </>
          )}
        </Tile>
      </dl>
    </section>
  );
}
