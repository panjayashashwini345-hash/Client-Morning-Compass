import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { markTaskDone } from "@/lib/board.functions";
import { burstConfetti } from "@/lib/confetti";

export interface ScreenPoint {
  x: number;
  y: number;
}

/** Marks a task done, refreshes the board and celebrates where the button was pressed. */
export function useTaskDone() {
  const queryClient = useQueryClient();
  const markDone = useServerFn(markTaskDone);
  const taskDone = useMutation({
    mutationFn: (input: { id: string; at: ScreenPoint }) => markDone({ data: { id: input.id } }),
    onSuccess: async (_result, input) => {
      burstConfetti(input.at.x, input.at.y);
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success("Task marked done");
    },
    onError: () => toast.error("Could not mark the task done. Please try again."),
  });
  return {
    onDone: (id: string, at: ScreenPoint) => taskDone.mutate({ id, at }),
    isBusy: (id: string) => taskDone.isPending && taskDone.variables?.id === id,
  };
}
