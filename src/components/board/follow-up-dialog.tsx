import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ClientAvatar } from "@/components/board/client-avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export function FollowUpDialog({
  open,
  onOpenChange,
  title = "Follow-up reminder",
  copiedText = "Reminder copied",
  subtitle,
  client = null,
  loading,
  message,
  error,
  onRetry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  /** The toast shown once the message is on the clipboard. */
  copiedText?: string;
  subtitle: string;
  client?: { id: string; name: string } | null;
  loading: boolean;
  message: string | null;
  error: string | null;
  onRetry: () => void;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => setCopied(false), [message, open]);

  async function copy() {
    if (message === null) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      toast.success(copiedText);
    } catch {
      toast.error("Could not copy. Select the text and copy it by hand.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>
        {client !== null && (
          <p className="flex items-center gap-2 text-sm font-medium text-foreground">
            <ClientAvatar name={client.name} seed={client.id} size="sm" />
            {client.name}
          </p>
        )}
        {loading ? (
          <div className="space-y-2 py-2" role="status" aria-label="Writing the message">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : message !== null ? (
          <p
            data-testid="follow-up-message"
            className="rounded-2xl bg-calm/60 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-foreground"
          >
            {message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">{error ?? "The message could not be written."}</p>
        )}
        <DialogFooter>
          {!loading && message === null && (
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          )}
          <Button onClick={copy} disabled={loading || message === null}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy message"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
