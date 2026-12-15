import { useState } from "react";
import { Field } from "@/components/board/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseSettingsForm, type SettingsInput } from "@/lib/forms";

/** The first-visit screen: who you are, and whether to start with example data or an empty desk. */
export function Welcome({
  busy,
  error,
  onStart,
}: {
  busy: boolean;
  error: string | null;
  onStart: (settings: SettingsInput, demo: boolean) => void;
}) {
  const [ownerName, setOwnerName] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function start(demo: boolean) {
    const checked = parseSettingsForm({ owner_name: ownerName, agency_name: agencyName });
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    onStart(checked.data, demo);
  }

  return (
    <div className="welcome-backdrop flex min-h-screen items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-card/70 bg-card shadow-desk">
        <div className="bg-sunrise px-6 py-8 sm:px-8">
          <p className="font-display text-sm font-semibold text-foreground/70">ClientDesk</p>
          <h1 className="mt-1 text-3xl font-semibold text-foreground">Welcome ☀️</h1>
          <p className="mt-2 text-sm text-foreground/75">
            Your calm morning desk for client work. Two quick things and you're in.
          </p>
        </div>
        <form
          noValidate
          className="space-y-4 px-6 py-6 sm:px-8"
          onSubmit={(e) => {
            e.preventDefault();
            start(true);
          }}
        >
          <Field id="welcome-name" label="Your name" error={errors["owner_name"]}>
            <Input
              id="welcome-name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Yashashwini"
              autoComplete="given-name"
              maxLength={60}
            />
          </Field>
          <Field id="welcome-agency" label="Agency name" error={errors["agency_name"]}>
            <Input
              id="welcome-agency"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder="e.g. Aryxly Crafts"
              autoComplete="organization"
              maxLength={80}
            />
          </Field>
          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            <Button type="submit" className="rounded-full" disabled={busy}>
              Try with demo data
            </Button>
            <Button type="button" variant="outline" className="rounded-full" disabled={busy} onClick={() => start(false)}>
              Start fresh (empty)
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Demo data is a set of example clients, tasks and payments. You can switch it off any time in Settings.
          </p>
          {error !== null && (
            <p role="alert" className="text-sm font-medium text-overdue">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
