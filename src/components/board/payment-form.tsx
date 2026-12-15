import { useState, type FormEvent } from "react";
import { DateField } from "@/components/board/date-field";
import { Field, FormActions, selectClass } from "@/components/board/form-field";
import { Input } from "@/components/ui/input";
import { PAYMENT_TYPE_LABELS, PAYMENT_TYPE_VALUES, type Client } from "@/lib/board";
import { parsePaymentForm, type PaymentFormValues, type PaymentInput } from "@/lib/forms";

/** The Add Payment and Edit Payment form. Calls onSubmit only with values that passed every check. */
export function PaymentForm({
  clients,
  initial,
  today,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  clients: Pick<Client, "id" | "name">[];
  initial: PaymentFormValues;
  /** Offered as the received date when the status is switched to Received. */
  today: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (input: PaymentInput) => void;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof PaymentFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = parsePaymentForm(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    onSubmit(checked.data);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <Field id="payment-client" label="Client" error={errors["client_id"]}>
        <select id="payment-client" className={selectClass} value={values.client_id} onChange={set("client_id")}>
          <option value="">Choose a client</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="payment-amount" label="Amount in ₹" error={errors["amount_inr"]}>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
            <span className="rounded-md bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">₹</span>
            <Input
              id="payment-amount"
              inputMode="decimal"
              value={values.amount_inr}
              onChange={set("amount_inr")}
              placeholder="22500"
              maxLength={16}
            />
          </div>
        </Field>
        <Field id="payment-type" label="Type" error={errors["payment_type"]}>
          <select id="payment-type" className={selectClass} value={values.payment_type} onChange={set("payment_type")}>
            <option value="">Choose a type</option>
            {PAYMENT_TYPE_VALUES.map((type) => (
              <option key={type} value={type}>
                {PAYMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="payment-due" label="Due date" error={errors["due_date"]}>
          <DateField id="payment-due" value={values.due_date} onChange={(due_date) => setValues((v) => ({ ...v, due_date }))} />
        </Field>
        <Field id="payment-status" label="Status" error={errors["status"]}>
          <select
            id="payment-status"
            className={selectClass}
            value={values.status}
            onChange={(e) =>
              setValues((v) => ({
                ...v,
                status: e.target.value,
                received_on: e.target.value === "received" && v.received_on === "" ? today : v.received_on,
              }))
            }
          >
            <option value="pending">Pending</option>
            <option value="received">Received</option>
          </select>
        </Field>
        {values.status === "received" && (
          <Field id="payment-received-on" label="Received date" error={errors["received_on"]}>
            <DateField
              id="payment-received-on"
              value={values.received_on}
              onChange={(received_on) => setValues((v) => ({ ...v, received_on }))}
            />
          </Field>
        )}
      </div>
      <FormActions submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
    </form>
  );
}
