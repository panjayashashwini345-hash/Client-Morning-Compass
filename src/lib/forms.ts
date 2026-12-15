import { z } from "zod";
import {
  BUSINESS_TYPE_VALUES,
  PAYMENT_TYPE_VALUES,
  TASK_STATUS_VALUES,
  type Client,
  type Payment,
  type Task,
} from "./board";

// What the client, task, payment and settings forms accept. The same schemas check the input in
// the browser (for the messages under each field) and again in the server functions.

const text = (max: number) => z.string().trim().max(max, `Please keep this to ${max} characters or fewer.`);
/** Free text that may be left empty; empty becomes null. */
const optionalText = (max: number) =>
  text(max)
    .transform((v) => (v === "" ? null : v))
    .nullable();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Please pick a valid date.")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "Please pick a valid date.");
const clientId = z.uuid("Please choose a client.");

export const clientInputSchema = z.object({
  name: text(120).min(1, "Please enter the client's name."),
  business_type: z.enum(BUSINESS_TYPE_VALUES, "Please choose a business type from the list.").nullable(),
  contact_person: optionalText(120),
  whatsapp: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number, for example 98765 43210.")
    .nullable(),
  email: z
    .string()
    .max(255, "Please keep this to 255 characters or fewer.")
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "That email address doesn't look right.")
    .nullable(),
  project_name: optionalText(160),
  project_value_inr: z
    .number("Enter the project value as a number, for example 45000.")
    .min(0, "The project value can't be below ₹0.")
    .max(1_000_000_000, "That project value is too large.")
    .nullable(),
  notes: optionalText(2000),
});
export type ClientInput = z.infer<typeof clientInputSchema>;

export const taskInputSchema = z.object({
  client_id: clientId,
  title: text(200).min(1, "Please give the task a title."),
  due_date: date.nullable(),
  priority: z.enum(["low", "medium", "high"], "Please choose a priority."),
  status: z.enum(TASK_STATUS_VALUES, "Please choose a status."),
  notes: optionalText(2000),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

export const paymentInputSchema = z
  .object({
    client_id: clientId,
    amount_inr: z
      .number("Please enter the amount in rupees, for example 22500.")
      .positive("The amount must be more than ₹0.")
      .max(1_000_000_000, "That amount is too large."),
    due_date: date.nullable(),
    payment_type: z.enum(PAYMENT_TYPE_VALUES, "Please choose a payment type."),
    status: z.enum(["pending", "received"], "Please choose a status."),
    received_on: date.nullable(),
  })
  .superRefine((p, ctx) => {
    if (p.status === "received" && p.received_on === null) {
      ctx.addIssue({ code: "custom", path: ["received_on"], message: "Please pick the date the payment was received." });
    }
  })
  // A pending payment never keeps a received date.
  .transform((p) => (p.status === "pending" ? { ...p, received_on: null } : p));
export type PaymentInput = z.infer<typeof paymentInputSchema>;

export const settingsInputSchema = z.object({
  owner_name: text(60).min(1, "Please tell us your name."),
  agency_name: text(80).min(1, "Please enter your agency's name."),
});
export type SettingsInput = z.infer<typeof settingsInputSchema>;

/** Either the checked values, or one friendly message per field that needs fixing. */
export type FormResult<T> = { ok: true; data: T } | { ok: false; errors: Record<string, string> };

function check<S extends z.ZodType>(schema: S, raw: unknown): FormResult<z.output<S>> {
  const parsed = schema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}

const orNull = (v: string) => (v.trim() === "" ? null : v.trim());
/** "45,000" and "₹ 45000" both read as 45000; empty reads as null. */
function rupees(v: string): number | null {
  const cleaned = v.replace(/[,\s₹]/g, "");
  return cleaned === "" ? null : Number(cleaned);
}
/** Keeps the ten digits of a number typed with spaces, dashes or a +91 / 0 prefix. */
export function whatsappDigits(v: string): string | null {
  let digits = v.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits === "" ? null : digits;
}

// Each form holds its fields as the text the user typed.

export interface ClientFormValues {
  name: string;
  business_type: string;
  contact_person: string;
  whatsapp: string;
  email: string;
  project_name: string;
  project_value_inr: string;
  notes: string;
}

export const emptyClientForm: ClientFormValues = {
  name: "",
  business_type: "",
  contact_person: "",
  whatsapp: "",
  email: "",
  project_name: "",
  project_value_inr: "",
  notes: "",
};

export function clientToForm(client: Client): ClientFormValues {
  return {
    name: client.name,
    business_type: client.business_type ?? "",
    contact_person: client.contact_person ?? "",
    whatsapp: client.whatsapp ?? "",
    email: client.email ?? "",
    project_name: client.project_name ?? "",
    project_value_inr: client.project_value_inr === null ? "" : String(client.project_value_inr),
    notes: client.notes ?? "",
  };
}

export function parseClientForm(form: ClientFormValues): FormResult<ClientInput> {
  return check(clientInputSchema, {
    name: form.name,
    business_type: orNull(form.business_type),
    contact_person: form.contact_person,
    whatsapp: whatsappDigits(form.whatsapp),
    email: orNull(form.email),
    project_name: form.project_name,
    project_value_inr: rupees(form.project_value_inr),
    notes: form.notes,
  });
}

export interface TaskFormValues {
  client_id: string;
  title: string;
  due_date: string;
  priority: string;
  status: string;
  notes: string;
}

export function emptyTaskForm(clientId: string): TaskFormValues {
  return { client_id: clientId, title: "", due_date: "", priority: "medium", status: "open", notes: "" };
}

export function taskToForm(task: Task): TaskFormValues {
  return {
    client_id: task.client_id,
    title: task.title,
    due_date: task.due_date ?? "",
    priority: task.priority,
    status: task.status,
    notes: task.notes ?? "",
  };
}

export function parseTaskForm(form: TaskFormValues): FormResult<TaskInput> {
  return check(taskInputSchema, { ...form, due_date: orNull(form.due_date) });
}

export interface PaymentFormValues {
  client_id: string;
  amount_inr: string;
  due_date: string;
  payment_type: string;
  status: string;
  received_on: string;
}

export function emptyPaymentForm(clientId: string): PaymentFormValues {
  return { client_id: clientId, amount_inr: "", due_date: "", payment_type: "", status: "pending", received_on: "" };
}

export function paymentToForm(payment: Payment): PaymentFormValues {
  return {
    client_id: payment.client_id,
    amount_inr: String(payment.amount_inr),
    due_date: payment.due_date ?? "",
    payment_type: payment.payment_type ?? "",
    status: payment.status,
    received_on: payment.received_on ?? "",
  };
}

export function parsePaymentForm(form: PaymentFormValues): FormResult<PaymentInput> {
  return check(paymentInputSchema, {
    ...form,
    // An empty amount fails the number check, with its friendly message.
    amount_inr: rupees(form.amount_inr) ?? undefined,
    due_date: orNull(form.due_date),
    received_on: orNull(form.received_on),
  });
}

export function parseSettingsForm(form: { owner_name: string; agency_name: string }): FormResult<SettingsInput> {
  return check(settingsInputSchema, form);
}
