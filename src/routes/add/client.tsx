import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AddPage } from "@/components/board/add-page";
import { ClientForm } from "@/components/board/client-form";
import { createClient } from "@/lib/board.functions";
import type { ClientInput } from "@/lib/forms";

export const Route = createFileRoute("/add/client")({
  head: () => ({
    meta: [
      { title: "Add client — ClientDesk" },
      { name: "description", content: "Add a client to ClientDesk with their contact and project details." },
      { property: "og:title", content: "Add client — ClientDesk" },
      { property: "og:description", content: "Add a client to ClientDesk with their contact and project details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AddClient,
});

function AddClient() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useServerFn(createClient);
  const save = useMutation({
    mutationFn: (input: ClientInput) => create({ data: input }),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ["board"] });
      toast.success("Client added");
      await navigate({ to: "/clients/$clientId", params: { clientId: saved.id } });
    },
    onError: () => toast.error("Could not save the client. Nothing was lost; please try again."),
  });

  return (
    <AddPage title="Add client" intro="Only the name is required. You can fill in the rest later.">
      <ClientForm submitLabel="Add client" busy={save.isPending} onSubmit={(input) => save.mutate(input)} />
    </AddPage>
  );
}
