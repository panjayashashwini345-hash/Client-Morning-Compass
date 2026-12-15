import { useState, type FormEvent } from "react";
import { DateField } from "@/components/board/date-field";
import { Field, FormActions, selectClass } from "@/components/board/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TASK_STATUS_LABELS, TASK_STATUS_VALUES, type Client, type Priority } from "@/lib/board";
import { priorityChip } from "@/lib/desk";
import { parseTaskForm, type TaskFormValues, type TaskInput } from "@/lib/forms";

const priorities: Priority[] = ["high", "medium", "low"];

/** The Add Task and Edit Task form. Calls onSubmit only with values that passed every check. */
export function TaskForm({
  clients,
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  clients: Pick<Client, "id" | "name">[];
  initial: TaskFormValues;
  submitLabel: string;
  busy: boolean;
  onSubmit: (input: TaskInput) => void;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof TaskFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = parseTaskForm(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    onSubmit(checked.data);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <Field id="task-client" label="Client" error={errors["client_id"]}>
        <select id="task-client" className={selectClass} value={values.client_id} onChange={set("client_id")}>
          <option value="">Choose a client</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field id="task-title" label="Task title" error={errors["title"]}>
        <Input id="task-title" value={values.title} onChange={set("title")} placeholder="e.g. Update menu prices on website" maxLength={200} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field id="task-due" label="Due date" error={errors["due_date"]}>
          <DateField id="task-due" value={values.due_date} onChange={(due_date) => setValues((v) => ({ ...v, due_date }))} />
        </Field>
        <Field id="task-priority" label="Priority" error={errors["priority"]}>
          <select id="task-priority" className={selectClass} value={values.priority} onChange={set("priority")}>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {priorityChip[p].label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="task-status" label="Status" error={errors["status"]}>
          <select id="task-status" className={selectClass} value={values.status} onChange={set("status")}>
            {TASK_STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="task-notes" label="Notes" optional error={errors["notes"]}>
        <Textarea id="task-notes" rows={3} value={values.notes} onChange={set("notes")} maxLength={2000} />
      </Field>
      <FormActions submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
    </form>
  );
}
