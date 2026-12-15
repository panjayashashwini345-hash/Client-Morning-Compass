import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** The frame around an Add form: back link, heading and the card the form sits in. */
export function AddPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/add" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" />
          Add
        </Link>
        <h1 className="mt-2 text-3xl font-semibold text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{intro}</p>
      </div>
      <div className="rounded-2xl bg-card p-5 shadow-desk sm:p-6">{children}</div>
    </div>
  );
}

/** Shown in place of a task or payment form while there is no client to attach it to. */
export function NeedsClient({ what }: { what: string }) {
  return (
    <div className="py-4 text-center">
      <p className="text-sm text-muted-foreground">Every {what} belongs to a client, and there are no clients yet 🌱</p>
      <Button asChild className="mt-4 rounded-full">
        <Link to="/add/client">Add a client first</Link>
      </Button>
    </div>
  );
}
