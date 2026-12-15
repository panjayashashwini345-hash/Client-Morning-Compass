import { describe, expect, it } from "vitest";
import { demoData, splitDemoClients } from "@/lib/demo";
import { contactLine, formatWhatsapp } from "@/lib/desk";
import {
  clientInputSchema,
  emptyClientForm,
  emptyPaymentForm,
  emptyTaskForm,
  parseClientForm,
  parsePaymentForm,
  parseSettingsForm,
  parseTaskForm,
  paymentInputSchema,
  taskInputSchema,
} from "@/lib/forms";

const clientId = "3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b";

describe("add client form", () => {
  it("needs only the client name", () => {
    const result = parseClientForm({ ...emptyClientForm, name: "  Brew & Bloom Café " });
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Brew & Bloom Café",
        business_type: null,
        contact_person: null,
        whatsapp: null,
        email: null,
        project_name: null,
        project_value_inr: null,
        notes: null,
      },
    });
  });

  it("asks for the name when it is empty", () => {
    const result = parseClientForm(emptyClientForm);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["name"]).toBe("Please enter the client's name.");
  });

  it("accepts a 10-digit Indian WhatsApp number, typed with spaces or +91", () => {
    for (const typed of ["9876543210", "98765 43210", "+91 98765 43210"]) {
      const result = parseClientForm({ ...emptyClientForm, name: "A", whatsapp: typed });
      expect(result.ok && result.data.whatsapp).toBe("9876543210");
    }
  });

  it("rejects a WhatsApp number that is not 10 digits or not an Indian mobile", () => {
    for (const typed of ["98765", "98765432101", "1234567890"]) {
      const result = parseClientForm({ ...emptyClientForm, name: "A", whatsapp: typed });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors["whatsapp"]).toMatch(/10-digit/);
    }
  });

  it("checks an email only when one is given, and reads the project value in rupees", () => {
    const bad = parseClientForm({ ...emptyClientForm, name: "A", email: "rohan@" });
    expect(bad.ok).toBe(false);
    const good = parseClientForm({ ...emptyClientForm, name: "A", email: "rohan@brew.in", project_value_inr: "45,000" });
    expect(good.ok && good.data.project_value_inr).toBe(45000);
    const negative = parseClientForm({ ...emptyClientForm, name: "A", project_value_inr: "-5" });
    expect(negative.ok).toBe(false);
  });
});

describe("add task form", () => {
  it("needs a client and a title", () => {
    const result = parseTaskForm(emptyTaskForm(""));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors["client_id"]).toBe("Please choose a client.");
      expect(result.errors["title"]).toBe("Please give the task a title.");
    }
  });

  it("saves a task with no due date and a Doing status", () => {
    const result = parseTaskForm({ ...emptyTaskForm(clientId), title: "Add banner", status: "doing", priority: "high" });
    expect(result.ok && result.data).toMatchObject({ due_date: null, status: "doing", priority: "high", notes: null });
  });
});

describe("add payment form", () => {
  const filled = { ...emptyPaymentForm(clientId), amount_inr: "22,500", payment_type: "advance" };

  it("needs an amount above zero", () => {
    for (const amount of ["", "0", "-100", "abc"]) {
      const result = parsePaymentForm({ ...filled, amount_inr: amount });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors["amount_inr"]).toBeDefined();
    }
    const ok = parsePaymentForm(filled);
    expect(ok.ok && ok.data.amount_inr).toBe(22500);
  });

  it("needs a type", () => {
    const result = parsePaymentForm({ ...filled, payment_type: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors["payment_type"]).toBe("Please choose a payment type.");
  });

  it("needs a received date only when the payment is received", () => {
    const missing = parsePaymentForm({ ...filled, status: "received" });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors["received_on"]).toBeDefined();
    const received = parsePaymentForm({ ...filled, status: "received", received_on: "2026-12-10" });
    expect(received.ok && received.data.received_on).toBe("2026-12-10");
  });

  it("drops the received date from a pending payment", () => {
    const pending = parsePaymentForm({ ...filled, status: "pending", received_on: "2026-12-10" });
    expect(pending.ok && pending.data.received_on).toBeNull();
  });
});

describe("welcome and settings", () => {
  it("needs both a name and an agency name", () => {
    const result = parseSettingsForm({ owner_name: " ", agency_name: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["agency_name", "owner_name"]);
    expect(parseSettingsForm({ owner_name: "Yashashwini", agency_name: "Aryxly Crafts" }).ok).toBe(true);
  });
});

describe("example data", () => {
  const today = "2026-12-14";
  const demo = demoData(today);

  it("has the 4 clients, 11 tasks and 7 payments, all valid for the forms", () => {
    expect(demo.clients.map((c) => c.name)).toEqual([
      "Brew & Bloom Café",
      "GreenAcre Plots",
      "Glow Skin Clinic",
      "FrameStory Studios",
    ]);
    expect(demo.tasks).toHaveLength(11);
    expect(demo.payments).toHaveLength(7);
    for (const c of demo.clients) {
      expect(clientInputSchema.safeParse({ ...c, email: null, notes: null }).success).toBe(true);
    }
    for (const { client, completed_on, ...t } of demo.tasks) {
      expect(demo.clients.some((c) => c.name === client)).toBe(true);
      expect(completed_on === null).toBe(t.status !== "done");
      expect(taskInputSchema.safeParse({ ...t, client_id: clientId, notes: null }).success).toBe(true);
    }
    for (const { client, ...p } of demo.payments) {
      expect(demo.clients.some((c) => c.name === client)).toBe(true);
      expect(paymentInputSchema.safeParse({ ...p, client_id: clientId }).success).toBe(true);
    }
  });

  it("dates everything from today", () => {
    const task = (title: string) => demo.tasks.find((t) => t.title === title);
    expect(task("Update menu prices on website")?.due_date).toBe("2026-12-14");
    expect(task("Upload 12 new plot photos")?.due_date).toBe("2026-12-12");
    expect(task("Connect WhatsApp booking bot")?.due_date).toBe("2026-12-15");
    expect(task("Fix mobile menu bug")?.completed_on).toBe("2026-12-13");
    const overdue = demo.payments.find((p) => p.client === "GreenAcre Plots" && p.status === "pending");
    expect(overdue).toMatchObject({ amount_inr: 20000, payment_type: "milestone", due_date: "2026-12-09" });
    const received = demo.payments.find((p) => p.client === "Glow Skin Clinic" && p.status === "received");
    expect(received?.received_on).toBe("2026-12-04");
  });

  it("switching demo mode off keeps an example client the user has added their own rows to", () => {
    expect(splitDemoClients(["a", "b", "c"], ["b", "b"])).toEqual({ keep: ["b"], remove: ["a", "c"] });
  });
});

describe("contact display", () => {
  it("shows a WhatsApp number with the +91 prefix", () => {
    expect(formatWhatsapp("9876543210")).toBe("+91 98765 43210");
    expect(contactLine({ contact_person: "Rohan Mehta", whatsapp: "9876543210" })).toBe("Rohan Mehta · +91 98765 43210");
    expect(contactLine({ contact_person: null, whatsapp: null })).toBe("No contact saved");
  });
});
