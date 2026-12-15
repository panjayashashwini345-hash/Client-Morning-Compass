import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Field } from "@/components/board/form-field";
import { PageError } from "@/components/board/page-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { settingsQueryOptions } from "@/lib/board-queries";
import { parseSettingsForm, type SettingsInput } from "@/lib/forms";
import { switchDemoMode, updateSettings } from "@/lib/workspace.functions";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — ClientDesk" },
      { name: "description", content: "Your name, your agency's name and demo mode for ClientDesk." },
      { property: "og:title", content: "Settings — ClientDesk" },
      { property: "og:description", content: "Your name, your agency's name and demo mode for ClientDesk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(settingsQueryOptions());
  },
  component: SettingsPage,
  errorComponent: PageError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function SettingsPage() {
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueryOptions());
  const [ownerName, setOwnerName] = useState(settings?.owner_name ?? "");
  const [agencyName, setAgencyName] = useState(settings?.agency_name ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const runSave = useServerFn(updateSettings);
  const save = useMutation({
    mutationFn: (input: SettingsInput) => runSave({ data: input }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Settings saved");
    },
    onError: () => toast.error("Could not save your settings. Please try again."),
  });

  const runDemo = useServerFn(switchDemoMode);
  const demo = useMutation({
    mutationFn: (on: boolean) => runDemo({ data: { on } }),
    onSuccess: async (_result, on) => {
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success(on ? "Example data loaded" : "Example data cleared. Your own data is untouched.");
    },
    onError: () => toast.error("Could not change demo mode. Please try again."),
  });
  // While the switch is saving, show where it is heading.
  const demoOn = demo.isPending ? demo.variables : (settings?.demo_mode ?? false);

  function submit(e: FormEvent) {
    e.preventDefault();
    const checked = parseSettingsForm({ owner_name: ownerName, agency_name: agencyName });
    if (!checked.ok) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    save.mutate(checked.data);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your name, your agency and the example data.</p>
      </div>

      <form noValidate onSubmit={submit} className="space-y-4 rounded-2xl bg-card p-5 shadow-desk sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">About you</h2>
        <Field id="settings-name" label="Your name" error={errors["owner_name"]} hint="Used in the greeting on the Today page.">
          <Input id="settings-name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} maxLength={60} />
        </Field>
        <Field id="settings-agency" label="Agency name" error={errors["agency_name"]}>
          <Input id="settings-agency" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} maxLength={80} />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" className="rounded-full" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>

      <section className="rounded-2xl bg-card p-5 shadow-desk sm:p-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0">
            <Label htmlFor="demo-mode" className="text-lg font-semibold text-foreground">
              Demo mode
            </Label>
            <p className="mt-1 text-sm text-muted-foreground">
              On loads four example clients with their tasks and payments. Off clears the example data only; the
              clients, tasks and payments you added yourself always stay.
            </p>
          </div>
          <Switch
            id="demo-mode"
            checked={demoOn}
            disabled={demo.isPending}
            onCheckedChange={(on) => demo.mutate(on)}
          />
        </div>
        {demo.isPending && (
          <p role="status" className="mt-3 text-xs text-muted-foreground">
            {demo.variables ? "Loading the example data…" : "Clearing the example data…"}
          </p>
        )}
      </section>
    </div>
  );
}
