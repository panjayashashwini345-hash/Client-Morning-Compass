import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function BriefSummary({
  summary,
  loading,
  error,
  onRetry,
}: {
  summary: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <section aria-label="Summary" aria-busy={loading} className="rounded-2xl bg-card px-5 py-4 shadow-desk">
      <p className="flex items-center gap-1.5 text-xs font-medium text-primary">
        <Sparkles className="size-3.5" aria-hidden />
        AI summary
      </p>
      {summary !== null ? (
        <p className="mt-2 text-sm leading-relaxed text-foreground">{summary}</p>
      ) : loading ? (
        <div className="mt-3 space-y-2" role="status" aria-label="Writing the summary">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-11/12" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            {error ?? "The summary could not be written."}
          </p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
