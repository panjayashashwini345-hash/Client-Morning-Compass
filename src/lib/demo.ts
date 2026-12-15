import { addDays, type BusinessType, type PaymentType, type Priority, type TaskStatus } from "./board";

// The example data behind demo mode. Every date is counted from "today", so it always looks current.

export interface DemoClient {
  name: string;
  business_type: BusinessType;
  contact_person: string;
  whatsapp: string;
  project_name: string;
  project_value_inr: number;
}

export interface DemoTask {
  client: string;
  title: string;
  due_date: string;
  priority: Priority;
  status: TaskStatus;
  completed_on: string | null;
}

export interface DemoPayment {
  client: string;
  amount_inr: number;
  payment_type: PaymentType;
  status: "pending" | "received";
  due_date: string;
  received_on: string | null;
}

const BREW = "Brew & Bloom Café";
const GREEN = "GreenAcre Plots";
const GLOW = "Glow Skin Clinic";
const FRAME = "FrameStory Studios";

export function demoData(today: string): { clients: DemoClient[]; tasks: DemoTask[]; payments: DemoPayment[] } {
  const day = (offset: number) => addDays(today, offset);
  const open = (client: string, title: string, offset: number, priority: Priority, status: TaskStatus): DemoTask => ({
    client,
    title,
    due_date: day(offset),
    priority,
    status,
    completed_on: null,
  });
  const done = (client: string, title: string, daysAgo: number): DemoTask => ({
    client,
    title,
    due_date: day(-daysAgo),
    priority: "medium",
    status: "done",
    completed_on: day(-daysAgo),
  });
  const pending = (client: string, amount_inr: number, payment_type: PaymentType, offset: number): DemoPayment => ({
    client,
    amount_inr,
    payment_type,
    status: "pending",
    due_date: day(offset),
    received_on: null,
  });
  const received = (client: string, amount_inr: number, payment_type: PaymentType, daysAgo: number): DemoPayment => ({
    client,
    amount_inr,
    payment_type,
    status: "received",
    due_date: day(-daysAgo),
    received_on: day(-daysAgo),
  });

  return {
    clients: [
      {
        name: BREW,
        business_type: "restaurant_cafe",
        contact_person: "Rohan Mehta",
        whatsapp: "9876543210",
        project_name: "Website + digital menu",
        project_value_inr: 45_000,
      },
      {
        name: GREEN,
        business_type: "real_estate",
        contact_person: "Sunitha Reddy",
        whatsapp: "9123456789",
        project_name: "Property listing website + admin panel",
        project_value_inr: 80_000,
      },
      {
        name: GLOW,
        business_type: "clinic_wellness",
        contact_person: "Dr. Kavya Rao",
        whatsapp: "9988766554",
        project_name: "Booking website + WhatsApp bot",
        project_value_inr: 60_000,
      },
      {
        name: FRAME,
        business_type: "photography_media",
        contact_person: "Arjun Varma",
        whatsapp: "9000011223",
        project_name: "Portfolio site redesign",
        project_value_inr: 35_000,
      },
    ],
    tasks: [
      open(BREW, "Update menu prices on website", 0, "high", "open"),
      open(BREW, "Add Christmas special banner", 2, "medium", "doing"),
      done(BREW, "Set up Google Business Profile", 3),
      open(GREEN, "Upload 12 new plot photos", -2, "high", "open"),
      open(GREEN, "Add enquiry form to each listing", 4, "medium", "open"),
      done(GREEN, "Build admin login page", 7),
      open(GLOW, "Connect WhatsApp booking bot", 1, "high", "doing"),
      open(GLOW, "Write treatment pages content", 6, "low", "open"),
      done(GLOW, "Fix mobile menu bug", 1),
      open(FRAME, "Share homepage design draft", 0, "medium", "doing"),
      open(FRAME, "Compress gallery images for speed", 5, "low", "open"),
    ],
    payments: [
      received(BREW, 22_500, "advance", 20),
      pending(BREW, 22_500, "final", 7),
      received(GREEN, 40_000, "advance", 30),
      pending(GREEN, 20_000, "milestone", -5),
      received(GLOW, 30_000, "advance", 10),
      pending(GLOW, 30_000, "final", 14),
      pending(FRAME, 17_500, "advance", 1),
    ],
  };
}

/**
 * When demo mode is switched off, an example client that the user has added their own tasks or
 * payments to is kept (and becomes the user's own); the other example clients are removed.
 */
export function splitDemoClients(demoClientIds: string[], idsStillInUse: string[]): { keep: string[]; remove: string[] } {
  const used = new Set(idsStillInUse);
  return {
    keep: demoClientIds.filter((id) => used.has(id)),
    remove: demoClientIds.filter((id) => !used.has(id)),
  };
}

/** The sample client message behind "Try an example" on the paste page. */
export const SAMPLE_MESSAGE = `hi bro, can u change the home page banner to the new year offer by friday?
also add 3 new dishes to the menu – paneer tikka, cold coffee, brownie.
i'll send the remaining 22,500 next week pakka 🙏`;
