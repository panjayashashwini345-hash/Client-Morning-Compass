import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, IndianRupee, ListChecks, Sparkles, UserPlus } from "lucide-react";

export const Route = createFileRoute("/add/")({
  head: () => ({
    meta: [
      { title: "Add — ClientDesk" },
      { name: "description", content: "Add to ClientDesk: paste or upload a chat for the AI to read, or add a client, task or payment by hand." },
      { property: "og:title", content: "Add — ClientDesk" },
      { property: "og:description", content: "Add to ClientDesk: paste or upload a chat for the AI to read, or add a client, task or payment by hand." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddChoice,
});

const choices = [
  {
    to: "/paste",
    title: "Paste or upload chat (AI)",
    text: "Drop in a client's messages or a screenshot. The AI finds the tasks and payments.",
    icon: Sparkles,
  },
  { to: "/add/client", title: "Add client", text: "A new client with their contact and project details.", icon: UserPlus },
  { to: "/add/task", title: "Add task", text: "One task with its due date, priority and status.", icon: ListChecks },
  { to: "/add/payment", title: "Add payment", text: "An advance, milestone, final or maintenance payment.", icon: IndianRupee },
] as const;

function AddChoice() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Add</h1>
        <p className="mt-1 text-sm text-muted-foreground">What would you like to add?</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {choices.map((choice) => (
          <li key={choice.to}>
            <Link
              to={choice.to}
              className="grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-card p-5 shadow-desk transition-transform hover:-translate-y-0.5"
            >
              <span className="flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <choice.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-base font-semibold text-foreground">{choice.title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{choice.text}</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
