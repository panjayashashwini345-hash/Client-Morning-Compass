import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { todayIn } from "./board";
import { settingsInputSchema } from "./forms";
import { completeSetup, loadSettings, saveSettings, setDemoMode, type Settings } from "./workspace.server";

const WORK_TIME_ZONE = "Asia/Kolkata";

export const getSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<Settings | null> => loadSettings(),
);

/** The welcome screen: saves the names and starts with the example data or an empty desk. */
export const finishSetup = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ settings: settingsInputSchema, demo: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    await completeSetup(data.settings, data.demo, todayIn(WORK_TIME_ZONE));
    return { ok: true as const };
  });

export const updateSettings = createServerFn({ method: "POST" })
  .inputValidator((d) => settingsInputSchema.parse(d))
  .handler(async ({ data }) => {
    await saveSettings(data);
    return { ok: true as const };
  });

export const switchDemoMode = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ on: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    await setDemoMode(data.on, todayIn(WORK_TIME_ZONE));
    return { ok: true as const };
  });
