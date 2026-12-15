import { queryOptions } from "@tanstack/react-query";
import { getBoard, getClientDetail } from "./board.functions";
import { getSettings } from "./workspace.functions";

export const boardQueryOptions = () =>
  queryOptions({
    queryKey: ["board"],
    queryFn: () => getBoard(),
  });

/** Under the "board" key, so every change to the board refreshes it too. */
export const clientDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["board", "client", id],
    queryFn: () => getClientDetail({ data: { id } }),
  });

export const settingsQueryOptions = () =>
  queryOptions({
    queryKey: ["settings"],
    queryFn: () => getSettings(),
  });
