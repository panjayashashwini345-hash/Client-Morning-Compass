import { z } from "zod";

// Pure board rules. "today" is always passed in as YYYY-MM-DD so they stay testable.

export type Priority = "low" | "medium" | "high";

export const BUSINESS_TYPE_VALUES = [
  "restaurant_cafe",
  "real_estate",
  "clinic_wellness",
  "retail_shop",
  "photography_media",
  "education",
  "other",
] as const;
export type BusinessType = (typeof BUSINESS_TYPE_VALUES)[number];
export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  restaurant_cafe: "Restaurant/Cafe",
  real_estate: "Real Estate",
  clinic_wellness: "Clinic/Wellness",
  retail_shop: "Retail Shop",
  photography_media: "Photography/Media",
  education: "Education",
  other: "Other",
};

export const TASK_STATUS_VALUES = ["open", "doing", "done"] as const;
export type TaskStatus = (typeof TASK_STATUS_VALUES)[number];
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = { open: "To do", doing: "Doing", done: "Done" };

export const PAYMENT_TYPE_VALUES = ["advance", "milestone", "final", "maintenance"] as const;
export type PaymentType = (typeof PAYMENT_TYPE_VALUES)[number];
export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  advance: "Advance",
  milestone: "Milestone",
  final: "Final",
  maintenance: "Maintenance",
};

export interface Client {
  id: string;
  name: string;
  business_type: BusinessType | null;
  contact_person: string | null;
  /** Ten digits, without the +91 prefix. */
  whatsapp: string | null;
  email: string | null;
  project_name: string | null;
  project_value_inr: number | null;
  notes: string | null;
  /** Example data, removed when demo mode is switched off. */
  is_demo: boolean;
}

export interface Task {
  id: string;
  client_id: string;
  title: string;
  due_date: string | null;
  priority: Priority;
  status: TaskStatus;
  notes: string | null;
  source_text: string | null;
  created_at: string;
  /** The work day it was marked done; null while it is not done. */
  completed_on: string | null;
}

export interface Payment {
  id: string;
  client_id: string;
  amount_inr: number;
  due_date: string | null;
  payment_type: PaymentType | null;
  status: "pending" | "received";
  /** The work day it was received; null while pending. */
  received_on: string | null;
}

/** "To do" and "Doing" both count as open work. */
export function isOpenTask(task: Task): boolean {
  return task.status !== "done";
}

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "Invalid date");

export const extractionSchema = z.strictObject({
  tasks: z.array(
    z.strictObject({
      title: z.string().trim().min(1).max(200),
      due_date: isoDate.nullable(),
      priority: z.enum(["low", "medium", "high"]),
    }),
  ),
  payments: z.array(
    z.strictObject({
      amount_inr: z.number().positive().max(1_000_000_000),
      due_date: isoDate.nullable(),
    }),
  ),
});

/** A screenshot travels as a data URL; the browser shrinks it below this length first. */
export const SCREENSHOT_MAX_CHARS = 6_000_000;

/** What the Add page sends for extraction: pasted text, a chat screenshot, or both. */
export const dumpInputSchema = z
  .object({
    text: z.string().trim().max(20_000),
    image: z
      .string()
      .max(SCREENSHOT_MAX_CHARS)
      .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
      .nullable(),
  })
  .refine((d) => d.text !== "" || d.image !== null, { message: "Add some text or a screenshot" });

export type DumpInput = z.infer<typeof dumpInputSchema>;

export type Extraction = z.infer<typeof extractionSchema>;

export type ExtractionResult = { ok: true; data: Extraction } | { ok: false; error: string };

/** Validates the model's raw text against the strict extraction shape. */
export function parseExtraction(raw: string): ExtractionResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "The AI reply was not valid JSON." };
  }
  const parsed = extractionSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, error: "The AI reply did not match the expected shape." };
  }
  return { ok: true, data: parsed.data };
}

/** What the review screen holds: every field as the text the user typed. */
export interface DraftInput {
  tasks: { title: string; due_date: string; priority: Priority }[];
  payments: { amount_inr: string; due_date: string }[];
}

export function extractionToDraft(extraction: Extraction): DraftInput {
  return {
    tasks: extraction.tasks.map((t) => ({ ...t, due_date: t.due_date ?? "" })),
    payments: extraction.payments.map((p) => ({
      amount_inr: String(p.amount_inr),
      due_date: p.due_date ?? "",
    })),
  };
}

/** Checks the reviewed rows before saving: same strict shape as the AI output, and never empty. */
export function parseDraft(draft: DraftInput): ExtractionResult {
  const parsed = extractionSchema.safeParse({
    tasks: draft.tasks.map((t) => ({
      title: t.title,
      due_date: t.due_date === "" ? null : t.due_date,
      priority: t.priority,
    })),
    payments: draft.payments.map((p) => ({
      amount_inr: p.amount_inr.trim() === "" ? Number.NaN : Number(p.amount_inr),
      due_date: p.due_date === "" ? null : p.due_date,
    })),
  });
  if (!parsed.success) {
    const [list, index, field] = parsed.error.issues[0]?.path ?? [];
    const row = `${list === "payments" ? "Payment" : "Task"} ${typeof index === "number" ? index + 1 : ""}`.trim();
    if (field === "title") return { ok: false, error: `${row} needs a title of up to 200 characters.` };
    if (field === "amount_inr") return { ok: false, error: `${row} needs an amount above zero.` };
    if (field === "due_date") return { ok: false, error: `${row} has an invalid date.` };
    return { ok: false, error: "Some rows are not filled in correctly." };
  }
  if (parsed.data.tasks.length + parsed.data.payments.length === 0) {
    return { ok: false, error: "Add at least one task or payment before saving." };
  }
  return { ok: true, data: parsed.data };
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from one YYYY-MM-DD date to another; negative when "to" is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

export interface Brief {
  dueToday: Task[];
  overdue: Task[];
  upcoming: Task[];
  paymentsOwed: Payment[];
}

const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

function byDueThenPriority(a: Task, b: Task): number {
  const ad = a.due_date ?? "9999-12-31";
  const bd = b.due_date ?? "9999-12-31";
  if (ad !== bd) return ad < bd ? -1 : 1;
  return priorityRank[a.priority] - priorityRank[b.priority];
}

/**
 * Due Today: open tasks due today. Overdue: open tasks due before today.
 * Upcoming: open tasks due in the next 7 days, plus open tasks with no date.
 * Payments Owed: every payment not yet received.
 */
export function buildBrief(tasks: Task[], payments: Payment[], today: string): Brief {
  const open = tasks.filter(isOpenTask);
  const horizon = addDays(today, 7);
  return {
    dueToday: open.filter((t) => t.due_date === today).sort(byDueThenPriority),
    overdue: open.filter((t) => t.due_date !== null && t.due_date < today).sort(byDueThenPriority),
    upcoming: open
      .filter((t) => t.due_date === null || (t.due_date > today && t.due_date <= horizon))
      .sort(byDueThenPriority),
    paymentsOwed: payments
      .filter((p) => p.status === "pending")
      .sort((a, b) => ((a.due_date ?? "9999") < (b.due_date ?? "9999") ? -1 : 1)),
  };
}

export function isPaymentOverdue(payment: Payment, today: string): boolean {
  return payment.status === "pending" && payment.due_date !== null && payment.due_date < today;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDue(date: string | null, today: string): string {
  if (date === null) return "No date";
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** A finished task, with the work day it was marked done. */
export interface DoneTask {
  id: string;
  client_id: string;
  title: string;
  completed_on: string;
}

/** How far back "recently completed" reaches, in days. */
export const RECENT_DAYS = 14;

export function monthStart(today: string): string {
  return `${today.slice(0, 7)}-01`;
}

export type Health = "green" | "amber" | "red";

/**
 * One client's health from their own tasks and payments.
 * Red: an open task past its date, or a pending payment past its date.
 * Amber: nothing late, but an open task or pending payment is due today or in the next 2 days.
 * Green: everything else.
 */
export function clientHealth(tasks: Task[], payments: Payment[], today: string): Health {
  const dates = [
    ...tasks.filter(isOpenTask).map((t) => t.due_date),
    ...payments.filter((p) => p.status === "pending").map((p) => p.due_date),
  ].filter((d): d is string => d !== null);
  if (dates.some((d) => d < today)) return "red";
  const soon = addDays(today, 2);
  if (dates.some((d) => d <= soon)) return "amber";
  return "green";
}

export interface MoneyStrip {
  totalPending: number;
  /** The pending payment that has been late the longest, if any is late. */
  mostOverdue: Payment | null;
}

export function moneyStrip(payments: Payment[], today: string): MoneyStrip {
  const pending = payments.filter((p) => p.status === "pending");
  const late = pending
    .filter((p) => isPaymentOverdue(p, today))
    .sort((a, b) => ((a.due_date ?? "") < (b.due_date ?? "") ? -1 : 1));
  return {
    totalPending: pending.reduce((sum, p) => sum + p.amount_inr, 0),
    mostOverdue: late[0] ?? null,
  };
}

export interface TopPick {
  taskId: string;
  reason: string;
}

export type TopThreeResult = { ok: true; picks: TopPick[] } | { ok: false; error: string };

const topThreeSchema = z.strictObject({
  picks: z.array(z.strictObject({ task_number: z.number().int(), reason: z.string().trim().min(1).max(240) })),
});

/**
 * Validates the model's Top 3. The model answers with positions in the numbered task list it was
 * given (1-based); picks outside the list and repeats are dropped, and at most 3 are kept.
 */
export function parseTopThree(raw: string, taskIds: string[]): TopThreeResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "The AI reply was not valid JSON." };
  }
  const parsed = topThreeSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: "The AI reply did not match the expected shape." };
  const picks: TopPick[] = [];
  for (const pick of parsed.data.picks) {
    const taskId = taskIds[pick.task_number - 1];
    if (taskId === undefined || picks.some((p) => p.taskId === taskId)) continue;
    picks.push({ taskId, reason: pick.reason });
    if (picks.length === 3) break;
  }
  if (picks.length === 0) return { ok: false, error: "The AI did not pick any task from the board." };
  return { ok: true, picks };
}
