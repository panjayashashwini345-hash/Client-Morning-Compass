import { Link } from "@tanstack/react-router";
import { LayoutGrid, Plus, Sun, Users } from "lucide-react";

const items = [
  { to: "/", label: "Today", icon: Sun },
  { to: "/board", label: "Board", icon: LayoutGrid },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/add", label: "Add", icon: Plus },
] as const;

/** Navigation for wider screens, shown in the top bar. */
export function TopNav() {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 text-sm md:flex">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.to === "/" }}
          className="rounded-full px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-accent data-[status=active]:text-accent-foreground"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Navigation for phones: a tab bar fixed to the bottom of the screen. */
export function BottomTabs() {
  return (
    <nav
      aria-label="Tabs"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="group flex flex-col items-center gap-1 px-2 py-2.5 text-[0.7rem] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary"
            >
              <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors group-data-[status=active]:bg-accent">
                <item.icon className="size-5" aria-hidden />
              </span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
