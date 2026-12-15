import { z } from "zod";
import {
  addDays,
  BUSINESS_TYPE_VALUES,
  monthStart,
  PAYMENT_TYPE_VALUES,
  RECENT_DAYS,
  TASK_STATUS_VALUES,
  type Client,
  type DoneTask,
  type Extraction,
  type Payment,
  type Task,
} from "./board";
import { createWorkspaceClient } from "./db.server";
import type { ClientInput, PaymentInput, TaskInput } from "./forms";

const CLIENT_COLUMNS =
  "id, name, business_type, contact_person, whatsapp, email, project_name, project_value_inr, notes, is_demo";
const TASK_COLUMNS = "id, client_id, title, due_date, priority, status, notes, source_text, created_at, completed_on";
const PAYMENT_COLUMNS = "id, client_id, amount_inr, due_date, payment_type, status, received_on";

const clientRow = z.object({
  id: z.string(),
  name: z.string(),
  business_type: z.enum(BUSINESS_TYPE_VALUES).nullable(),
  contact_person: z.string().nullable(),
  whatsapp: z.string().nullable(),
  email: z.string().nullable(),
  project_name: z.string().nullable(),
  project_value_inr: z
    .union([z.number(), z.string()])
    .nullable()
    .transform((v) => (v === null ? null : Number(v))),
  notes: z.string().nullable(),
  is_demo: z.boolean(),
});

const taskRow = z.object({
  id: z.string(),
  client_id: z.string(),
  title: z.string(),
  due_date: z.string().nullable(),
  priority: z.enum(["low", "medium", "high"]),
  status: z.enum(TASK_STATUS_VALUES),
  notes: z.string().nullable(),
  source_text: z.string().nullable(),
  created_at: z.string(),
  completed_on: z.string().nullable(),
});

const paymentRow = z.object({
  id: z.string(),
  client_id: z.string(),
  amount_inr: z.coerce.number(),
  due_date: z.string().nullable(),
  payment_type: z.enum(PAYMENT_TYPE_VALUES).nullable(),
  status: z.enum(["pending", "received"]),
  received_on: z.string().nullable(),
});

export interface Board {
  clients: Client[];
  /** Tasks still to do or in progress. */
  tasks: Task[];
  /** Payments not yet received. */
  payments: Payment[];
  /** Tasks marked done in the last RECENT_DAYS days, newest first. */
  recentlyDone: DoneTask[];
  /** Rupees marked received since the first of this month. */
  receivedThisMonthInr: number;
}

/** One client with everything on file for them, finished work and received payments included. */
export interface ClientDetail {
  client: Client;
  tasks: Task[];
  payments: Payment[];
}

const doneRow = z.object({ id: z.string(), client_id: z.string(), title: z.string(), completed_on: z.string() });

function fail(what: string, error: { message: string }): never {
  console.error(`${what} failed`, error.message);
  throw new Error(`${what} failed`);
}

/**
 * Every client, plus the work still open (tasks not done and payments not yet received) and what
 * was recently finished: tasks done in the last RECENT_DAYS days and money received this month.
 */
export async function loadBoard(today: string): Promise<Board> {
  const db = createWorkspaceClient();
  const [clients, tasks, payments, done, received] = await Promise.all([
    db.from("clients").select(CLIENT_COLUMNS).order("name"),
    db
      .from("tasks")
      .select(TASK_COLUMNS)
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(500),
    db
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("status", "pending")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(500),
    db
      .from("tasks")
      .select("id, client_id, title, completed_on")
      .eq("status", "done")
      .gte("completed_on", addDays(today, -RECENT_DAYS))
      .order("completed_on", { ascending: false })
      .limit(200),
    db
      .from("payments")
      .select("amount_inr")
      .eq("status", "received")
      .gte("received_on", monthStart(today))
      .limit(1000),
  ]);
  if (done.error) fail("Loading finished tasks", done.error);
  if (received.error) fail("Loading received payments", received.error);
  if (clients.error) fail("Loading clients", clients.error);
  if (tasks.error) fail("Loading tasks", tasks.error);
  if (payments.error) fail("Loading payments", payments.error);
  return {
    clients: z.array(clientRow).parse(clients.data),
    tasks: z.array(taskRow).parse(tasks.data),
    payments: z.array(paymentRow).parse(payments.data),
    recentlyDone: z.array(doneRow).parse(done.data),
    receivedThisMonthInr: z
      .array(z.object({ amount_inr: z.coerce.number() }))
      .parse(received.data)
      .reduce((sum, p) => sum + p.amount_inr, 0),
  };
}

async function findClient(id: string): Promise<Client | null> {
  const db = createWorkspaceClient();
  const client = await db.from("clients").select(CLIENT_COLUMNS).eq("id", id).maybeSingle();
  if (client.error) fail("Loading the client", client.error);
  return client.data ? clientRow.parse(client.data) : null;
}

export async function loadClientDetail(id: string): Promise<ClientDetail | null> {
  const db = createWorkspaceClient();
  const client = await findClient(id);
  if (!client) return null;
  const [tasks, payments] = await Promise.all([
    db
      .from("tasks")
      .select(TASK_COLUMNS)
      .eq("client_id", id)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(500),
    db
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("client_id", id)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(500),
  ]);
  if (tasks.error) fail("Loading tasks", tasks.error);
  if (payments.error) fail("Loading payments", payments.error);
  return {
    client,
    tasks: z.array(taskRow).parse(tasks.data),
    payments: z.array(paymentRow).parse(payments.data),
  };
}

export async function setTaskDone(id: string, today: string): Promise<void> {
  const db = createWorkspaceClient();
  const { data, error } = await db
    .from("tasks")
    .update({ status: "done", completed_on: today })
    .eq("id", id)
    .select("id");
  if (error) fail("Marking the task done", error);
  if (data.length === 0) throw new Error("Task not found");
}

export async function setPaymentReceived(id: string, today: string): Promise<void> {
  const db = createWorkspaceClient();
  const { data, error } = await db
    .from("payments")
    .update({ status: "received", received_on: today })
    .eq("id", id)
    .select("id");
  if (error) fail("Marking the payment received", error);
  if (data.length === 0) throw new Error("Payment not found");
}

export async function findPaymentWithClient(
  id: string,
): Promise<{ payment: Payment; client: Client } | null> {
  const db = createWorkspaceClient();
  const payment = await db.from("payments").select(PAYMENT_COLUMNS).eq("id", id).maybeSingle();
  if (payment.error) fail("Loading the payment", payment.error);
  if (!payment.data) return null;
  const parsed = paymentRow.parse(payment.data);
  const client = await findClient(parsed.client_id);
  if (!client) return null;
  return { payment: parsed, client };
}

/** One client and the tasks finished for them in the last RECENT_DAYS days, newest first. */
export async function findClientWithRecentWork(
  id: string,
  today: string,
): Promise<{ client: Client; done: DoneTask[] } | null> {
  const db = createWorkspaceClient();
  const client = await findClient(id);
  if (!client) return null;
  const done = await db
    .from("tasks")
    .select("id, client_id, title, completed_on")
    .eq("client_id", id)
    .eq("status", "done")
    .gte("completed_on", addDays(today, -RECENT_DAYS))
    .order("completed_on", { ascending: false })
    .limit(30);
  if (done.error) fail("Loading finished tasks", done.error);
  return { client, done: z.array(doneRow).parse(done.data) };
}

export async function insertExtraction(
  clientId: string,
  sourceText: string,
  extraction: Extraction,
): Promise<{ tasks: number; payments: number }> {
  const db = createWorkspaceClient();
  const client = await db.from("clients").select("id").eq("id", clientId).maybeSingle();
  if (client.error) fail("Loading the client", client.error);
  if (!client.data) throw new Error("Client not found");

  if (extraction.tasks.length > 0) {
    const { error } = await db.from("tasks").insert(
      extraction.tasks.map((t) => ({
        client_id: clientId,
        title: t.title,
        due_date: t.due_date,
        priority: t.priority,
        source_text: sourceText,
      })),
    );
    if (error) fail("Saving tasks", error);
  }
  if (extraction.payments.length > 0) {
    const { error } = await db.from("payments").insert(
      extraction.payments.map((p) => ({
        client_id: clientId,
        amount_inr: p.amount_inr,
        due_date: p.due_date,
      })),
    );
    if (error) fail("Saving payments", error);
  }
  return { tasks: extraction.tasks.length, payments: extraction.payments.length };
}

// Rows added, changed and removed by hand, through the forms.

export async function insertClient(input: ClientInput): Promise<{ id: string }> {
  const db = createWorkspaceClient();
  const { data, error } = await db.from("clients").insert(input).select("id").single();
  if (error) fail("Saving the client", error);
  return { id: data.id };
}

export async function updateClientRow(id: string, input: ClientInput): Promise<void> {
  const db = createWorkspaceClient();
  const { data, error } = await db.from("clients").update(input).eq("id", id).select("id");
  if (error) fail("Saving the client", error);
  if (data.length === 0) throw new Error("Client not found");
}

export async function insertTask(input: TaskInput, today: string): Promise<void> {
  const db = createWorkspaceClient();
  const { error } = await db
    .from("tasks")
    .insert({ ...input, completed_on: input.status === "done" ? today : null });
  if (error) fail("Saving the task", error);
}

/** A task keeps the day it was first finished; moving it back to To do or Doing clears that day. */
export async function updateTaskRow(id: string, input: TaskInput, today: string): Promise<void> {
  const db = createWorkspaceClient();
  const current = await db.from("tasks").select("completed_on").eq("id", id).maybeSingle();
  if (current.error) fail("Loading the task", current.error);
  if (!current.data) throw new Error("Task not found");
  const completed_on = input.status === "done" ? (current.data.completed_on ?? today) : null;
  const { error } = await db.from("tasks").update({ ...input, completed_on }).eq("id", id);
  if (error) fail("Saving the task", error);
}

export async function insertPayment(input: PaymentInput): Promise<void> {
  const db = createWorkspaceClient();
  const { error } = await db.from("payments").insert(input);
  if (error) fail("Saving the payment", error);
}

export async function updatePaymentRow(id: string, input: PaymentInput): Promise<void> {
  const db = createWorkspaceClient();
  const { data, error } = await db.from("payments").update(input).eq("id", id).select("id");
  if (error) fail("Saving the payment", error);
  if (data.length === 0) throw new Error("Payment not found");
}

/** Removes one row. Deleting a client also removes its tasks and payments. */
export async function deleteRow(table: "clients" | "tasks" | "payments", id: string): Promise<void> {
  const db = createWorkspaceClient();
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) fail("Deleting", error);
}
