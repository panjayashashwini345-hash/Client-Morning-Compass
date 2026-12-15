import type { Client, Priority } from "./board";

// Presentation rules for the "calm morning desk" look. Pure, so they render the same on server and client.

export const WORK_TIME_ZONE = "Asia/Kolkata";

/** Hour of the day (0-23) in the given time zone. */
export function hourIn(timeZone: string, now: Date = new Date()): number {
  const text = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone }).format(now);
  return Number(text) % 24;
}

/** Morning from 5:00, afternoon from 12:00, evening from 17:00 until 5:00. */
export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export type ChipTone = "urgent" | "soon" | "later";

export const priorityChip: Record<Priority, { label: string; tone: ChipTone }> = {
  high: { label: "Urgent", tone: "urgent" },
  medium: { label: "Soon", tone: "soon" },
  low: { label: "Later", tone: "later" },
};

/**
 * Up to two letters: the first letters of the first two words, or the first two letters of a single word.
 * Words that are only symbols, such as "&", are skipped.
 */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  const first = words[0];
  if (first === undefined) return "?";
  const second = words[1];
  const letters = second === undefined ? first.slice(0, 2) : `${first.charAt(0)}${second.charAt(0)}`;
  return letters.toUpperCase();
}

export const AVATAR_TONES = 6;

/** A stable colour slot (1-6) for a client, so the same client always gets the same colour. */
export function avatarTone(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100_003;
  }
  return (hash % AVATAR_TONES) + 1;
}

/** The words and colour slot for a client's health. */
export function healthBadge(health: "green" | "amber" | "red"): { label: string; tone: "ok" | "soon" | "urgent" } {
  if (health === "red") return { label: "Needs attention", tone: "urgent" };
  if (health === "amber") return { label: "Due soon", tone: "soon" };
  return { label: "On track", tone: "ok" };
}

/** A stored 10-digit number as it is shown: "+91 98765 43210". */
export function formatWhatsapp(digits: string): string {
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Who to reach at a client, in one line: contact person and WhatsApp number when saved. */
export function contactLine(client: Pick<Client, "contact_person" | "whatsapp">): string {
  const parts = [client.contact_person, client.whatsapp === null ? null : formatWhatsapp(client.whatsapp)];
  const line = parts.filter((p): p is string => p !== null && p !== "").join(" · ");
  return line === "" ? "No contact saved" : line;
}
