import { supabase } from "@/integrations/supabase/client";

/**
 * Kai's memory is written on its side, once per conversation, when the conversation ends.
 * These calls only say which chat to look at; the chat itself is read from the saved copy, never sent from here.
 * A failure is silent for the member: the chat is picked up by the next catch-up.
 */
const inFlight = new Set<string>();

export async function syncConversationMemory(conversationId: string | null | undefined): Promise<boolean> {
  if (!conversationId || inFlight.has(conversationId)) return false;
  inFlight.add(conversationId);
  try {
    const { data, error } = await supabase.functions.invoke("kai-memory", { body: { conversationId } });
    if (error) return false;
    return Array.isArray(data?.results) && data.results.some((r: { status?: string }) => r.status === "written");
  } catch {
    return false;
  } finally {
    inFlight.delete(conversationId);
  }
}

/** Summarises chats that ended without a clean goodbye, such as a closed tab. Runs once per browser session. */
export async function catchUpMemory(): Promise<boolean> {
  const key = "kai_memory_catch_up";
  if (sessionStorage.getItem(key)) return false;
  sessionStorage.setItem(key, String(Date.now()));
  try {
    const { data, error } = await supabase.functions.invoke("kai-memory", { body: { catchUp: true } });
    if (error) return false;
    return Array.isArray(data?.results) && data.results.some((r: { status?: string }) => r.status === "written");
  } catch {
    return false;
  }
}

export const MEMORY_IDLE_MS = 10 * 60 * 1000;
