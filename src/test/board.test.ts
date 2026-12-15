import { describe, expect, it } from "vitest";
import {
  buildBrief,
  clientHealth,
  dumpInputSchema,
  isPaymentOverdue,
  moneyStrip,
  monthStart,
  parseDraft,
  parseExtraction,
  parseTopThree,
  type Payment,
  type Task,
} from "@/lib/board";

const today = "2026-12-14";
const task = (id: string, due_date: string | null, status: Task["status"] = "open"): Task => ({
  id,
  client_id: "c1",
  title: id,
  due_date,
  priority: "medium",
  status,
  notes: null,
  source_text: null,
  created_at: "2026-12-01T00:00:00Z",
  completed_on: null,
});
const payment = (id: string, due_date: string, status: Payment["status"] = "pending"): Payment => ({
  id,
  client_id: "c1",
  amount_inr: 1000,
  due_date,
  payment_type: null,
  status,
  received_on: null,
});

describe("morning brief sections", () => {
  const tasks = [
    task("today", "2026-12-14"),
    task("late", "2026-12-10"),
    task("in7", "2026-12-21"),
    task("in8", "2026-12-22"),
    task("done-late", "2026-12-10", "done"),
  ];
  const brief = buildBrief(tasks, [payment("p1", "2026-12-01"), payment("p2", "2026-12-01", "received")], today);

  it("puts open tasks due today in Due Today", () => {
    expect(brief.dueToday.map((t) => t.id)).toEqual(["today"]);
  });
  it("puts open tasks past their date in Overdue, never done ones", () => {
    expect(brief.overdue.map((t) => t.id)).toEqual(["late"]);
  });
  it("limits Upcoming to the next 7 days", () => {
    expect(brief.upcoming.map((t) => t.id)).toEqual(["in7"]);
  });
  it("lists only payments not yet received as owed", () => {
    expect(brief.paymentsOwed.map((p) => p.id)).toEqual(["p1"]);
  });
  it("flags a pending payment past its date as overdue", () => {
    expect(isPaymentOverdue(payment("p", "2026-12-13"), today)).toBe(true);
    expect(isPaymentOverdue(payment("p", "2026-12-14"), today)).toBe(false);
    expect(isPaymentOverdue(payment("p", "2026-12-01", "received"), today)).toBe(false);
  });
});

describe("AI extraction validation", () => {
  it("accepts the strict shape", () => {
    const r = parseExtraction(
      JSON.stringify({
        tasks: [{ title: "Fix header", due_date: "2026-12-16", priority: "high" }],
        payments: [{ amount_inr: 25000, due_date: null }],
      }),
    );
    expect(r.ok).toBe(true);
  });
  it("rejects non-JSON, extra keys, bad priority and bad dates", () => {
    expect(parseExtraction("sure! here you go").ok).toBe(false);
    expect(parseExtraction(JSON.stringify({ tasks: [], payments: [], notes: "x" })).ok).toBe(false);
    expect(
      parseExtraction(JSON.stringify({ tasks: [{ title: "a", due_date: null, priority: "urgent" }], payments: [] })).ok,
    ).toBe(false);
    expect(
      parseExtraction(JSON.stringify({ tasks: [], payments: [{ amount_inr: 500, due_date: "next Friday" }] })).ok,
    ).toBe(false);
    expect(parseExtraction(JSON.stringify({ tasks: [], payments: [{ amount_inr: -5, due_date: null }] })).ok).toBe(false);
  });
});

describe("reviewed rows before saving", () => {
  it("turns edited text fields into rows to save, with empty dates as no date", () => {
    const r = parseDraft({
      tasks: [{ title: " Fix header ", due_date: "", priority: "high" }],
      payments: [{ amount_inr: "25000", due_date: "2026-12-20" }],
    });
    expect(r).toEqual({
      ok: true,
      data: {
        tasks: [{ title: "Fix header", due_date: null, priority: "high" }],
        payments: [{ amount_inr: 25000, due_date: "2026-12-20" }],
      },
    });
  });
  it("refuses a task without a title, a payment without a positive amount, and an empty list", () => {
    expect(parseDraft({ tasks: [{ title: "  ", due_date: "", priority: "low" }], payments: [] }).ok).toBe(false);
    expect(parseDraft({ tasks: [], payments: [{ amount_inr: "", due_date: "" }] }).ok).toBe(false);
    expect(parseDraft({ tasks: [], payments: [{ amount_inr: "0", due_date: "" }] }).ok).toBe(false);
    expect(parseDraft({ tasks: [], payments: [] }).ok).toBe(false);
  });
});

describe("client health", () => {
  it("is green when nothing is late or due within 2 days", () => {
    expect(clientHealth([task("far", "2026-12-17"), task("undated", null)], [payment("p", "2026-12-20")], today)).toBe("green");
    expect(clientHealth([], [], today)).toBe("green");
  });
  it("is amber when something is due within 2 days", () => {
    expect(clientHealth([task("today", "2026-12-14")], [], today)).toBe("amber");
    expect(clientHealth([task("in2", "2026-12-16")], [], today)).toBe("amber");
    expect(clientHealth([], [payment("p", "2026-12-15")], today)).toBe("amber");
  });
  it("is red for an overdue task or a late payment", () => {
    expect(clientHealth([task("late", "2026-12-13"), task("today", "2026-12-14")], [], today)).toBe("red");
    expect(clientHealth([], [payment("p", "2026-12-10")], today)).toBe("red");
  });
  it("ignores done tasks and received payments", () => {
    expect(clientHealth([task("late", "2026-12-01", "done")], [payment("p", "2026-12-01", "received")], today)).toBe("green");
  });
});

describe("money strip", () => {
  it("totals pending payments and finds the one late the longest", () => {
    const strip = moneyStrip(
      [payment("soon", "2026-12-20"), payment("late", "2026-12-10"), payment("latest", "2026-12-02"), payment("got", "2026-11-01", "received")],
      today,
    );
    expect(strip.totalPending).toBe(3000);
    expect(strip.mostOverdue?.id).toBe("latest");
  });
  it("has no most overdue payment when none is late", () => {
    expect(moneyStrip([payment("soon", "2026-12-20")], today).mostOverdue).toBeNull();
  });
  it("counts received money from the first of the month", () => {
    expect(monthStart("2026-12-14")).toBe("2026-12-01");
  });
});

describe("today's top 3", () => {
  const ids = ["a", "b", "c", "d"];
  const reply = (picks: unknown) => JSON.stringify({ picks });
  it("maps list numbers to tasks and keeps the reasons", () => {
    expect(parseTopThree(reply([{ task_number: 2, reason: " Broken for the client " }]), ids)).toEqual({
      ok: true,
      picks: [{ taskId: "b", reason: "Broken for the client" }],
    });
  });
  it("keeps at most 3 and drops repeats and numbers outside the list", () => {
    const r = parseTopThree(
      reply([
        { task_number: 1, reason: "x" },
        { task_number: 1, reason: "again" },
        { task_number: 9, reason: "missing" },
        { task_number: 3, reason: "y" },
        { task_number: 4, reason: "z" },
        { task_number: 2, reason: "fourth" },
      ]),
      ids,
    );
    expect(r.ok && r.picks.map((p) => p.taskId)).toEqual(["a", "c", "d"]);
  });
  it("refuses a reply with no usable pick or the wrong shape", () => {
    expect(parseTopThree(reply([{ task_number: 0, reason: "x" }]), ids).ok).toBe(false);
    expect(parseTopThree(reply([{ task_number: 1 }]), ids).ok).toBe(false);
    expect(parseTopThree("not json", ids).ok).toBe(false);
  });
});

describe("what the Add page may send", () => {
  const image = "data:image/jpeg;base64,AAAA";
  it("accepts text, a screenshot, or both", () => {
    expect(dumpInputSchema.safeParse({ text: "fix header", image: null }).success).toBe(true);
    expect(dumpInputSchema.safeParse({ text: "", image }).success).toBe(true);
    expect(dumpInputSchema.safeParse({ text: "note", image }).success).toBe(true);
  });
  it("refuses nothing at all and files that are not pictures", () => {
    expect(dumpInputSchema.safeParse({ text: "  ", image: null }).success).toBe(false);
    expect(dumpInputSchema.safeParse({ text: "", image: "data:application/pdf;base64,AAAA" }).success).toBe(false);
    expect(dumpInputSchema.safeParse({ text: "", image: "https://example.com/a.png" }).success).toBe(false);
  });
});

describe("tasks in progress", () => {
  it("counts a Doing task as open work on the brief and for client health", () => {
    const doing = task("doing", "2026-12-10", "doing");
    expect(buildBrief([doing], [], today).overdue.map((t) => t.id)).toEqual(["doing"]);
    expect(clientHealth([doing], [], today)).toBe("red");
    expect(buildBrief([task("finished", "2026-12-10", "done")], [], today).overdue).toEqual([]);
  });
});
