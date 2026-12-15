import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Database client for the shared workspace. The tables are closed to the public data API, so
 * this privileged client is the only way in: use it only from board.server.ts, behind server
 * functions that validate their input.
 */
export function createWorkspaceClient() {
  return supabaseAdmin;
}
