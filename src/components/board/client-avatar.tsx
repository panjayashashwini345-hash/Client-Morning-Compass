import { avatarTone, initials } from "@/lib/desk";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-7 text-[0.65rem]",
  md: "size-9 text-xs",
  lg: "size-12 text-sm",
} as const;

/** A client's coloured circle with initials. The colour is stable per client. */
export function ClientAvatar({
  name,
  seed,
  size = "md",
  className,
}: {
  name: string;
  seed: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-testid="client-avatar"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide text-avatar-foreground select-none",
        sizes[size],
        className,
      )}
      style={{ backgroundColor: `var(--avatar-${avatarTone(seed)})` }}
    >
      {initials(name)}
    </span>
  );
}
