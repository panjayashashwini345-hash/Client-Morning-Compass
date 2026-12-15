import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function PageError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-2xl bg-card px-6 py-10 text-center shadow-desk">
      <h1 className="text-xl font-semibold text-foreground">This page did not load</h1>
      <p className="mt-2 text-sm text-muted-foreground">Your data is safe. Please try again.</p>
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
