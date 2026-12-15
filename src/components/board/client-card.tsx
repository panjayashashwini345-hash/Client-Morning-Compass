import { Link } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/board/client-avatar";
import { RowMenu } from "@/components/board/row-menu";
import { BUSINESS_TYPE_LABELS, formatINR, RECENT_DAYS, type Client, type Health } from "@/lib/board";
import { contactLine, healthBadge } from "@/lib/desk";
import { cn } from "@/lib/utils";

const tones = {
  ok: { pill: "bg-ok-soft text-ok", dot: "bg-ok" },
  soon: { pill: "bg-soon-soft text-soon", dot: "bg-soon" },
  urgent: { pill: "bg-urgent-soft text-urgent", dot: "bg-urgent" },
} as const;

export function HealthBadge({ health }: { health: Health }) {
  const badge = healthBadge(health);
  return (
    <span
      data-health={health}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        tones[badge.tone].pill,
      )}
    >
      <span aria-hidden className={cn("size-2 rounded-full", tones[badge.tone].dot)} />
      {badge.label}
    </span>
  );
}

/** One client: who they are, how they are doing, what is open and what they owe. */
export function ClientCard({
  client,
  health,
  openTasks,
  pendingInr,
  recentlyDone,
  onClientUpdate,
  onEdit,
  onDelete,
}: {
  client: Client;
  health: Health;
  openTasks: number;
  pendingInr: number;
  /** How many tasks were finished for this client recently; the update is written from them. */
  recentlyDone: number;
  onClientUpdate: (id: string) => void;
  onEdit: (client: Client) => void;
  onDelete: (client: Client) => void;
}) {
  const project = [
    client.project_name,
    client.project_value_inr === null ? null : formatINR(client.project_value_inr),
  ].filter((part): part is string => part !== null);
  return (
    <li aria-label={client.name} className="flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-desk">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
        <ClientAvatar name={client.name} seed={client.id} size="lg" />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-foreground">
            <Link to="/clients/$clientId" params={{ clientId: client.id }} className="hover:underline">
              {client.name}
            </Link>
          </h2>
          <p className="text-sm text-muted-foreground">{contactLine(client)}</p>
        </div>
        <RowMenu label={client.name} onEdit={() => onEdit(client)} onDelete={() => onDelete(client)} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <HealthBadge health={health} />
        {client.business_type !== null && (
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
            {BUSINESS_TYPE_LABELS[client.business_type]}
          </span>
        )}
        {client.is_demo && (
          <span className="rounded-full border border-dashed border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
            Example
          </span>
        )}
      </div>
      {project.length > 0 && <p className="text-sm text-foreground">{project.join(" · ")}</p>}
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-muted px-3 py-2">
          <dt className="text-xs text-muted-foreground">Open tasks</dt>
          <dd className="text-base font-semibold text-foreground">{openTasks}</dd>
        </div>
        <div className="rounded-xl bg-muted px-3 py-2">
          <dt className="text-xs text-muted-foreground">Pending</dt>
          <dd className="text-base font-semibold text-foreground">{formatINR(pendingInr)}</dd>
        </div>
      </dl>
      <div className="mt-auto space-y-1.5">
        <Button
          variant="secondary"
          size="sm"
          className="rounded-full"
          disabled={recentlyDone === 0}
          onClick={() => onClientUpdate(client.id)}
        >
          <MessageCircle className="size-4" />
          Client update
        </Button>
        <p className="text-xs text-muted-foreground">
          {recentlyDone === 0
            ? `Nothing finished in the last ${RECENT_DAYS} days yet`
            : `${recentlyDone} ${recentlyDone === 1 ? "task" : "tasks"} finished in the last ${RECENT_DAYS} days`}
        </p>
      </div>
    </li>
  );
}
