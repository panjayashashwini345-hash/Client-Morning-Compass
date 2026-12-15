import { formatINR } from "@/lib/board";
import { cn } from "@/lib/utils";

function StatPill({ label, value, alert = false }: { label: string; value: string; alert?: boolean }) {
  return (
    <li className="inline-flex items-baseline gap-2 rounded-full bg-card/75 px-4 py-2 shadow-desk backdrop-blur-sm">
      <span className={cn("text-base font-semibold text-foreground", alert && "text-urgent")}>{value}</span>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </li>
  );
}

/** The sunrise header: greeting, today's date and the three numbers that matter first. */
export function DeskHeader({
  greeting,
  name,
  dateLabel,
  dueToday,
  overdue,
  pendingInr,
}: {
  greeting: string;
  name: string;
  dateLabel: string;
  dueToday: number;
  overdue: number;
  pendingInr: number;
}) {
  return (
    <header className="rounded-3xl bg-sunrise px-5 py-7 shadow-desk sm:px-8 sm:py-9">
      <p className="text-sm font-medium text-foreground/70">{dateLabel}</p>
      <h1 className="mt-1 text-3xl font-semibold text-foreground sm:text-4xl">
        {greeting}, {name}
      </h1>
      <ul aria-label="Today at a glance" className="mt-5 flex flex-wrap gap-2">
        <StatPill label="Due today" value={String(dueToday)} />
        <StatPill label="Overdue" value={String(overdue)} alert={overdue > 0} />
        <StatPill label="Pending" value={formatINR(pendingInr)} />
      </ul>
    </header>
  );
}
