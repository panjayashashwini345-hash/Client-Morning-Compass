import { useState, type FormEvent } from "react";
import { Field, FormActions, selectClass } from "@/components/board/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPE_VALUES } from "@/lib/board";
import { emptyClientForm, parseClientForm, type ClientFormValues, type ClientInput } from "@/lib/forms";

/** The Add Client and Edit Client form. Calls onSubmit only with values that passed every check. */
export function ClientForm({
  initial = emptyClientForm,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: ClientFormValues;
  submitLabel: string;
  busy: boolean;
  onSubmit: (input: ClientInput) => void;
  onCancel?: () => void;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof ClientFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = parseClientForm(values);
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    onSubmit(checked.data);
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <Field id="client-name" label="Client name" error={errors["name"]}>
        <Input id="client-name" value={values.name} onChange={set("name")} placeholder="e.g. Brew & Bloom Café" maxLength={120} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="client-business-type" label="Business type" error={errors["business_type"]}>
          <select id="client-business-type" className={selectClass} value={values.business_type} onChange={set("business_type")}>
            <option value="">Choose a type</option>
            {BUSINESS_TYPE_VALUES.map((type) => (
              <option key={type} value={type}>
                {BUSINESS_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="client-contact-person" label="Contact person name" error={errors["contact_person"]}>
          <Input id="client-contact-person" value={values.contact_person} onChange={set("contact_person")} placeholder="e.g. Rohan Mehta" maxLength={120} />
        </Field>
        <Field
          id="client-whatsapp"
          label="WhatsApp number"
          error={errors["whatsapp"]}
          hint="10 digits. The +91 is added for you."
        >
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
            <span className="rounded-md bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">+91</span>
            <Input
              id="client-whatsapp"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={values.whatsapp}
              onChange={set("whatsapp")}
              placeholder="98765 43210"
              maxLength={16}
            />
          </div>
        </Field>
        <Field id="client-email" label="Email" optional error={errors["email"]}>
          <Input id="client-email" type="email" value={values.email} onChange={set("email")} placeholder="name@example.com" maxLength={255} />
        </Field>
        <Field id="client-project-name" label="Project name" error={errors["project_name"]}>
          <Input id="client-project-name" value={values.project_name} onChange={set("project_name")} placeholder="e.g. Website redesign" maxLength={160} />
        </Field>
        <Field id="client-project-value" label="Total project value in ₹" error={errors["project_value_inr"]}>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
            <span className="rounded-md bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">₹</span>
            <Input
              id="client-project-value"
              inputMode="decimal"
              value={values.project_value_inr}
              onChange={set("project_value_inr")}
              placeholder="45000"
              maxLength={16}
            />
          </div>
        </Field>
      </div>
      <Field id="client-notes" label="Notes" optional error={errors["notes"]}>
        <Textarea id="client-notes" rows={3} value={values.notes} onChange={set("notes")} maxLength={2000} />
      </Field>
      <FormActions submitLabel={submitLabel} busy={busy} onCancel={onCancel} />
    </form>
  );
}
