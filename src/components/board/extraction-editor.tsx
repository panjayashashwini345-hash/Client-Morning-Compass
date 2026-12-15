import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR, type DraftInput, type Priority } from "@/lib/board";

export type Draft = DraftInput;

const selectClass =
  "h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50";

function replaceAt<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

export function ExtractionEditor({
  draft,
  onChange,
}: {
  draft: Draft;
  onChange: (draft: Draft) => void;
}) {
  return (
    <div className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-foreground">Tasks ({draft.tasks.length})</legend>
        {draft.tasks.map((t, i) => (
          <div
            key={i}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-2xl bg-card p-3 shadow-desk sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
          >
            <Input
              aria-label={`Task ${i + 1} title`}
              value={t.title}
              onChange={(e) => onChange({ ...draft, tasks: replaceAt(draft.tasks, i, { title: e.target.value }) })}
              className="col-span-2 sm:col-span-1"
            />
            <Input
              type="date"
              aria-label={`Task ${i + 1} due date`}
              value={t.due_date}
              onChange={(e) => onChange({ ...draft, tasks: replaceAt(draft.tasks, i, { due_date: e.target.value }) })}
              className="w-auto"
            />
            <select
              aria-label={`Task ${i + 1} priority`}
              value={t.priority}
              onChange={(e) =>
                onChange({
                  ...draft,
                  tasks: replaceAt(draft.tasks, i, { priority: e.target.value as Priority }),
                })
              }
              className={selectClass}
            >
              <option value="high">Urgent</option>
              <option value="medium">Soon</option>
              <option value="low">Later</option>
            </select>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove task ${i + 1}`}
              onClick={() => onChange({ ...draft, tasks: draft.tasks.filter((_, j) => j !== i) })}
            >
              <X className="size-4" />
            </Button>
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({ ...draft, tasks: [...draft.tasks, { title: "", due_date: "", priority: "medium" }] })
          }
        >
          <Plus className="size-4" /> Add task
        </Button>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-foreground">
          Payments ({draft.payments.length})
        </legend>
        {draft.payments.map((p, i) => (
          <div
            key={i}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 rounded-2xl bg-card p-3 shadow-desk"
          >
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              aria-label={`Payment ${i + 1} amount in rupees`}
              value={p.amount_inr}
              onChange={(e) =>
                onChange({ ...draft, payments: replaceAt(draft.payments, i, { amount_inr: e.target.value }) })
              }
            />
            <Input
              type="date"
              aria-label={`Payment ${i + 1} due date`}
              value={p.due_date}
              onChange={(e) =>
                onChange({ ...draft, payments: replaceAt(draft.payments, i, { due_date: e.target.value }) })
              }
              className="w-auto"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove payment ${i + 1}`}
              onClick={() => onChange({ ...draft, payments: draft.payments.filter((_, j) => j !== i) })}
            >
              <X className="size-4" />
            </Button>
            {Number(p.amount_inr) > 0 && (
              <p className="col-span-3 px-1 text-xs text-muted-foreground">{formatINR(Number(p.amount_inr))}</p>
            )}
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange({ ...draft, payments: [...draft.payments, { amount_inr: "", due_date: "" }] })}
        >
          <Plus className="size-4" /> Add payment
        </Button>
      </fieldset>
    </div>
  );
}
