import { AVATAR_TONES } from "./desk";

/** A small burst of confetti around a point on screen. Skipped for people who prefer reduced motion. */
export function burstConfetti(x: number, y: number): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.createElement("div");
  host.className = "confetti-host";
  host.setAttribute("aria-hidden", "true");
  host.style.left = `${x}px`;
  host.style.top = `${y}px`;
  const pieces = 18;
  for (let i = 0; i < pieces; i += 1) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.5;
    const distance = 36 + Math.random() * 54;
    piece.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    piece.style.setProperty("--dy", `${Math.sin(angle) * distance - 24}px`);
    piece.style.setProperty("--rot", `${Math.random() * 540 - 270}deg`);
    piece.style.backgroundColor = `var(--avatar-${(i % AVATAR_TONES) + 1})`;
    host.append(piece);
  }
  document.body.append(host);
  window.setTimeout(() => host.remove(), 1000);
}
