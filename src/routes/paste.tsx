import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, Sparkles, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ExtractionEditor, type Draft } from "@/components/board/extraction-editor";
import { extractionToDraft, parseDraft, type Extraction } from "@/lib/board";
import { boardQueryOptions } from "@/lib/board-queries";
import { extractDump, saveExtraction } from "@/lib/board.functions";
import { SAMPLE_MESSAGE } from "@/lib/demo";
import { fileToScreenshot, ScreenshotError } from "@/lib/screenshot";
import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/board/client-avatar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/paste")({
  head: () => ({
    meta: [
      { title: "Paste dump — ClientDesk" },
      {
        name: "description",
        content: "Paste client messages or upload a chat screenshot; ClientDesk turns them into tasks and payments.",
      },
      { property: "og:title", content: "Paste dump — ClientDesk" },
      {
        property: "og:description",
        content: "Paste client messages or upload a chat screenshot; ClientDesk turns them into tasks and payments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(boardQueryOptions());
  },
  component: PasteDump,
  errorComponent: PasteError,
  notFoundComponent: () => <p className="text-sm text-muted-foreground">This page does not exist.</p>,
});

function PasteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-3xl rounded-2xl bg-card px-6 py-10 text-center shadow-desk">
      <h1 className="text-xl font-semibold text-foreground">This page did not load</h1>
      <Button
        className="mt-5"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

function PasteDump() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: board } = useSuspenseQuery(boardQueryOptions());
  const { clients } = board;

  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [text, setText] = useState("");
  // The chosen chat screenshot, shrunk and ready to send.
  const [image, setImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // The reviewed rows, and the exact text they were extracted from.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sourceText, setSourceText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const runExtract = useServerFn(extractDump);
  const runSave = useServerFn(saveExtraction);
  const extract = useMutation({
    mutationFn: (dump: { text: string; image: string | null }) => runExtract({ data: dump }),
    onMutate: () => setError(null),
    onSuccess: (result, dump) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const pasted = dump.text.trim();
      setSourceText(dump.image === null ? pasted : ["[Chat screenshot]", pasted].filter(Boolean).join("\n\n"));
      setDraft(extractionToDraft(result.data));
    },
    onError: () => setError("Extraction failed. Your text and screenshot are still here; please try again."),
  });

  const save = useMutation({
    mutationFn: (input: { clientId: string; sourceText: string; extraction: Extraction }) =>
      runSave({ data: input }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success(
        `Saved ${saved.tasks} ${saved.tasks === 1 ? "task" : "tasks"} and ${saved.payments} ${saved.payments === 1 ? "payment" : "payments"}`,
      );
      await navigate({ to: "/" });
    },
    onError: () => setError("Saving failed. Nothing was lost; please try again."),
  });

  async function onPickImage(file: File | undefined) {
    if (!file) return;
    setError(null);
    setImageBusy(true);
    try {
      setImage({ name: file.name, dataUrl: await fileToScreenshot(file) });
    } catch (e) {
      setError(e instanceof ScreenshotError ? e.message : "This picture could not be opened. Try another screenshot.");
    } finally {
      setImageBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  function onSave() {
    if (draft === null) return;
    const checked = parseDraft(draft);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    save.mutate({ clientId, sourceText, extraction: checked.data });
  }

  const selectedClient = clients.find((c) => c.id === clientId);
  const found = draft === null ? 0 : draft.tasks.length + draft.payments.length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-foreground sm:text-4xl">Paste dump</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Drop in a client's messages or your notes, or upload a chat screenshot. You review everything
          before it is saved.
        </p>
      </div>

      <div className="space-y-5 rounded-2xl bg-card p-5 shadow-desk sm:p-6">
      <div className="space-y-2">
        <Label htmlFor="client">Client</Label>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <ClientAvatar name={selectedClient?.name ?? ""} seed={selectedClient?.id ?? ""} />
        <select
          id="client"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          disabled={clients.length === 0}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 disabled:text-muted-foreground"
        >
          {clients.length === 0 && <option value="">No clients yet</option>}
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        </div>
        {clients.length === 0 && (
          <p className="text-xs text-muted-foreground">
            You need a client first.{" "}
            <Link to="/add/client" className="font-medium text-primary underline-offset-4 hover:underline">
              Add a client
            </Link>
          </p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="dump">Messages or notes</Label>
          <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => setText(SAMPLE_MESSAGE)}>
            <Sparkles className="size-4" />
            Try an example
          </Button>
        </div>
        <Textarea
          id="dump"
          rows={10}
          maxLength={20000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Hi, can you fix the header on mobile by Friday? Also I'll send the ₹25,000 for the landing page next week."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="screenshot">Chat screenshot</Label>
        <input
          ref={fileInput}
          id="screenshot"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => void onPickImage(e.target.files?.[0])}
        />
        {image === null ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              disabled={imageBusy}
              onClick={() => fileInput.current?.click()}
            >
              <ImagePlus className="size-4" />
              {imageBusy ? "Preparing…" : "Upload a screenshot"}
            </Button>
            <p className="text-xs text-muted-foreground">PNG, JPG or WebP. Use it instead of, or together with, the text.</p>
          </div>
        ) : (
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border p-2">
            <img
              src={image.dataUrl}
              alt="Chosen chat screenshot"
              className="size-16 rounded-xl object-cover object-top"
            />
            <p className="truncate text-sm text-foreground">{image.name}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove screenshot"
              onClick={() => setImage(null)}
            >
              <X className="size-4" />
            </Button>
          </div>
        )}
      </div>

      <Button
        className="rounded-full"
        variant={draft === null ? "default" : "outline"}
        disabled={
          (text.trim() === "" && image === null) || clientId === "" || imageBusy || extract.isPending || save.isPending
        }
        onClick={() => extract.mutate({ text, image: image?.dataUrl ?? null })}
      >
        {extract.isPending ? "Reading…" : draft === null ? "Extract tasks and payments" : "Extract again"}
      </Button>
      </div>

      {draft !== null && (
        <section aria-label="Review" className="space-y-4 pt-2">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Review before saving</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {found === 0
                ? "Nothing was found. You can add rows by hand."
                : "Edit anything that looks off, then save."}
            </p>
          </div>
          <ExtractionEditor draft={draft} onChange={setDraft} />
          <Button className="rounded-full" disabled={save.isPending || extract.isPending} onClick={onSave}>
            {save.isPending ? "Saving…" : "Save to board"}
          </Button>
        </section>
      )}

      {error !== null && (
        <p role="alert" className="text-sm font-medium text-overdue">
          {error}
        </p>
      )}
    </div>
  );
}
