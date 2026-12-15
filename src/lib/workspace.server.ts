import { demoData, splitDemoClients } from "./demo";
import { createWorkspaceClient } from "./db.server";
import type { SettingsInput } from "./forms";

/** Who the workspace belongs to, and whether the example data is loaded. */
export interface Settings {
  owner_name: string;
  agency_name: string;
  demo_mode: boolean;
}

function fail(what: string, error: { message: string }): never {
  console.error(`${what} failed`, error.message);
  throw new Error(`${what} failed`);
}

/** Null until the welcome screen has been filled in. */
export async function loadSettings(): Promise<Settings | null> {
  const db = createWorkspaceClient();
  const { data, error } = await db
    .from("workspace_settings")
    .select("owner_name, agency_name, demo_mode")
    .maybeSingle();
  if (error) fail("Loading settings", error);
  return data;
}

/**
 * Removes the example rows and nothing else. An example client the user has added their own tasks
 * or payments to is kept and becomes the user's own.
 */
export async function clearDemoData(): Promise<void> {
  const db = createWorkspaceClient();
  const tasks = await db.from("tasks").delete().eq("is_demo", true);
  if (tasks.error) fail("Clearing example tasks", tasks.error);
  const payments = await db.from("payments").delete().eq("is_demo", true);
  if (payments.error) fail("Clearing example payments", payments.error);

  const demoClients = await db.from("clients").select("id").eq("is_demo", true);
  if (demoClients.error) fail("Loading example clients", demoClients.error);
  const ids = demoClients.data.map((c) => c.id);
  if (ids.length === 0) return;

  const [usedByTasks, usedByPayments] = await Promise.all([
    db.from("tasks").select("client_id").in("client_id", ids),
    db.from("payments").select("client_id").in("client_id", ids),
  ]);
  if (usedByTasks.error) fail("Checking example clients", usedByTasks.error);
  if (usedByPayments.error) fail("Checking example clients", usedByPayments.error);
  const { keep, remove } = splitDemoClients(
    ids,
    [...usedByTasks.data, ...usedByPayments.data].map((row) => row.client_id),
  );
  if (keep.length > 0) {
    const kept = await db.from("clients").update({ is_demo: false }).in("id", keep);
    if (kept.error) fail("Keeping clients in use", kept.error);
  }
  if (remove.length > 0) {
    const removed = await db.from("clients").delete().in("id", remove).eq("is_demo", true);
    if (removed.error) fail("Clearing example clients", removed.error);
  }
}

export async function loadDemoData(today: string): Promise<void> {
  const db = createWorkspaceClient();
  const demo = demoData(today);
  const clients = await db
    .from("clients")
    .insert(demo.clients.map((c) => ({ ...c, is_demo: true })))
    .select("id, name");
  if (clients.error) fail("Loading example clients", clients.error);
  const idByName = new Map(clients.data.map((c) => [c.name, c.id]));
  const idOf = (name: string) => {
    const id = idByName.get(name);
    if (id === undefined) throw new Error("Example client missing");
    return id;
  };
  const tasks = await db
    .from("tasks")
    .insert(demo.tasks.map(({ client, ...task }) => ({ ...task, client_id: idOf(client), is_demo: true })));
  if (tasks.error) fail("Loading example tasks", tasks.error);
  const payments = await db
    .from("payments")
    .insert(demo.payments.map(({ client, ...payment }) => ({ ...payment, client_id: idOf(client), is_demo: true })));
  if (payments.error) fail("Loading example payments", payments.error);
}

/** Example data is always replaced as a whole, so switching it on twice never doubles it. */
async function applyDemoMode(on: boolean, today: string): Promise<void> {
  await clearDemoData();
  if (on) await loadDemoData(today);
}

export async function completeSetup(input: SettingsInput, withDemo: boolean, today: string): Promise<void> {
  const db = createWorkspaceClient();
  await applyDemoMode(withDemo, today);
  const { error } = await db.from("workspace_settings").upsert({ id: true, ...input, demo_mode: withDemo });
  if (error) fail("Saving settings", error);
}

export async function saveSettings(input: SettingsInput): Promise<void> {
  const db = createWorkspaceClient();
  const { error } = await db.from("workspace_settings").update(input).eq("id", true);
  if (error) fail("Saving settings", error);
}

export async function setDemoMode(on: boolean, today: string): Promise<void> {
  const db = createWorkspaceClient();
  await applyDemoMode(on, today);
  const { error } = await db.from("workspace_settings").update({ demo_mode: on }).eq("id", true);
  if (error) fail("Saving demo mode", error);
}
