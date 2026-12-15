import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AiUnavailableError } from "./ai.server";
import {
  dumpInputSchema,
  extractionSchema,
  isPaymentOverdue,
  RECENT_DAYS,
  todayIn,
  type ExtractionResult,
  type TopPick,
} from "./board";
import {
  draftClientUpdate,
  draftPaymentReminder,
  extractFromDump,
  pickTopThree,
  summariseBoard,
} from "./board-ai.server";
import {
  deleteRow,
  findClientWithRecentWork,
  findPaymentWithClient,
  insertClient,
  insertExtraction,
  insertPayment,
  insertTask,
  loadBoard,
  loadClientDetail,
  setPaymentReceived,
  setTaskDone,
  updateClientRow,
  updatePaymentRow,
  updateTaskRow,
  type ClientDetail,
} from "./board.server";
import { clientInputSchema, paymentInputSchema, taskInputSchema } from "./forms";

const WORK_TIME_ZONE = "Asia/Kolkata";
const idInput = z.object({ id: z.uuid() });
const dumpText = z.string().trim().min(1).max(20_000);

export const getBoard = createServerFn({ method: "GET" }).handler(async () =>
  loadBoard(todayIn(WORK_TIME_ZONE)),
);

export const markTaskDone = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }) => {
    await setTaskDone(data.id, todayIn(WORK_TIME_ZONE));
    return { ok: true as const };
  });

export const markPaymentReceived = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }) => {
    await setPaymentReceived(data.id, todayIn(WORK_TIME_ZONE));
    return { ok: true as const };
  });

export const getBriefSummary = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ summary: string | null; error: string | null }> => {
    try {
      const today = todayIn(WORK_TIME_ZONE);
      const summary = await summariseBoard(await loadBoard(today), today);
      return { summary, error: null };
    } catch (error) {
      if (error instanceof AiUnavailableError) return { summary: null, error: error.message };
      throw error;
    }
  },
);

export const getTopThree = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ picks: TopPick[]; error: string | null }> => {
    try {
      const today = todayIn(WORK_TIME_ZONE);
      const result = await pickTopThree(await loadBoard(today), today);
      return result.ok ? { picks: result.picks, error: null } : { picks: [], error: result.error };
    } catch (error) {
      if (error instanceof AiUnavailableError) return { picks: [], error: error.message };
      throw error;
    }
  },
);

export const extractDump = createServerFn({ method: "POST" })
  .inputValidator((d) => dumpInputSchema.parse(d))
  .handler(async ({ data }): Promise<ExtractionResult> => {
    try {
      return await extractFromDump(data, todayIn(WORK_TIME_ZONE));
    } catch (error) {
      if (error instanceof AiUnavailableError) return { ok: false, error: error.message };
      throw error;
    }
  });

export const saveExtraction = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        clientId: z.uuid(),
        sourceText: dumpText,
        extraction: extractionSchema.refine((e) => e.tasks.length + e.payments.length > 0, {
          message: "Nothing to save",
        }),
      })
      .parse(d),
  )
  .handler(async ({ data }) => insertExtraction(data.clientId, data.sourceText, data.extraction));

export const draftFollowUp = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; message: string } | { ok: false; error: string }> => {
    const today = todayIn(WORK_TIME_ZONE);
    const found = await findPaymentWithClient(data.id);
    if (!found || !isPaymentOverdue(found.payment, today)) {
      return { ok: false, error: "This payment is no longer overdue." };
    }
    try {
      const message = await draftPaymentReminder(found.payment, found.client, today);
      if (message === "") return { ok: false, error: "The AI returned an empty message. Please try again." };
      return { ok: true, message };
    } catch (error) {
      if (error instanceof AiUnavailableError) return { ok: false, error: error.message };
      throw error;
    }
  });

export const draftClientProgress = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }): Promise<{ ok: true; message: string } | { ok: false; error: string }> => {
    const found = await findClientWithRecentWork(data.id, todayIn(WORK_TIME_ZONE));
    if (!found) return { ok: false, error: "This client no longer exists." };
    if (found.done.length === 0) {
      return { ok: false, error: `No tasks were finished for this client in the last ${RECENT_DAYS} days.` };
    }
    try {
      const message = await draftClientUpdate(found.client, found.done);
      if (message === "") return { ok: false, error: "The AI returned an empty message. Please try again." };
      return { ok: true, message };
    } catch (error) {
      if (error instanceof AiUnavailableError) return { ok: false, error: error.message };
      throw error;
    }
  });

// The forms: add, edit and delete by hand.

const done = { ok: true as const };

export const getClientDetail = createServerFn({ method: "GET" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }): Promise<ClientDetail | null> => loadClientDetail(data.id));

export const createClient = createServerFn({ method: "POST" })
  .inputValidator((d) => clientInputSchema.parse(d))
  .handler(async ({ data }) => insertClient(data));

export const updateClient = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid(), input: clientInputSchema }).parse(d))
  .handler(async ({ data }) => {
    await updateClientRow(data.id, data.input);
    return done;
  });

export const deleteClient = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }) => {
    await deleteRow("clients", data.id);
    return done;
  });

export const createTask = createServerFn({ method: "POST" })
  .inputValidator((d) => taskInputSchema.parse(d))
  .handler(async ({ data }) => {
    await insertTask(data, todayIn(WORK_TIME_ZONE));
    return done;
  });

export const updateTask = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid(), input: taskInputSchema }).parse(d))
  .handler(async ({ data }) => {
    await updateTaskRow(data.id, data.input, todayIn(WORK_TIME_ZONE));
    return done;
  });

export const deleteTask = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }) => {
    await deleteRow("tasks", data.id);
    return done;
  });

export const createPayment = createServerFn({ method: "POST" })
  .inputValidator((d) => paymentInputSchema.parse(d))
  .handler(async ({ data }) => {
    await insertPayment(data);
    return done;
  });

export const updatePayment = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.uuid(), input: paymentInputSchema }).parse(d))
  .handler(async ({ data }) => {
    await updatePaymentRow(data.id, data.input);
    return done;
  });

export const deletePayment = createServerFn({ method: "POST" })
  .inputValidator((d) => idInput.parse(d))
  .handler(async ({ data }) => {
    await deleteRow("payments", data.id);
    return done;
  });
