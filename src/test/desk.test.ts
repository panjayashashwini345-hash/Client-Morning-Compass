import { describe, expect, it } from "vitest";
import { formatINR } from "@/lib/board";
import { avatarTone, greetingFor, hourIn, initials, priorityChip } from "@/lib/desk";

describe("calm morning desk rules", () => {
  it("greets by time of day", () => {
    expect(greetingFor(8)).toBe("Good morning");
    expect(greetingFor(11)).toBe("Good morning");
    expect(greetingFor(12)).toBe("Good afternoon");
    expect(greetingFor(16)).toBe("Good afternoon");
    expect(greetingFor(17)).toBe("Good evening");
    expect(greetingFor(1)).toBe("Good evening");
  });

  it("reads the hour in India time", () => {
    expect(hourIn("Asia/Kolkata", new Date("2026-12-13T19:36:00Z"))).toBe(1);
    expect(hourIn("Asia/Kolkata", new Date("2026-12-13T03:00:00Z"))).toBe(8);
  });

  it("names priorities Urgent, Soon and Later", () => {
    expect(priorityChip.high).toEqual({ label: "Urgent", tone: "urgent" });
    expect(priorityChip.medium).toEqual({ label: "Soon", tone: "soon" });
    expect(priorityChip.low).toEqual({ label: "Later", tone: "later" });
  });

  it("writes money in the Indian number format", () => {
    expect(formatINR(125000)).toBe("₹1,25,000");
    expect(formatINR(40000)).toBe("₹40,000");
  });

  it("builds avatar initials and a stable colour per client", () => {
    expect(initials("Mehta Interiors")).toBe("MI");
    expect(initials("aryxly")).toBe("AR");
    expect(initials("  ")).toBe("?");
    expect(avatarTone("client-1")).toBe(avatarTone("client-1"));
    expect(avatarTone("client-1")).toBeGreaterThanOrEqual(1);
    expect(avatarTone("client-1")).toBeLessThanOrEqual(6);
  });
});

describe("client health badge", () => {
  it("names green, amber and red", async () => {
    const { healthBadge } = await import("@/lib/desk");
    expect(healthBadge("green")).toEqual({ label: "On track", tone: "ok" });
    expect(healthBadge("amber")).toEqual({ label: "Due soon", tone: "soon" });
    expect(healthBadge("red")).toEqual({ label: "Needs attention", tone: "urgent" });
  });
});

describe("avatar initials with symbols", () => {
  it("skips words that are only symbols", () => {
    expect(initials("Brew & Bloom Café")).toBe("BB");
  });
});
