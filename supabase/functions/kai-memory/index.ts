/**
 * Writes Kai's memory for the signed-in member: one summary per conversation and lasting facts, in one model call.
 * Reads the conversation from the database with the caller's own client, so a caller can only summarise their own chats.
 * Never counts against the member's messages and never returns memory text.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { KAI_MODEL_CONFIG } from '../_shared/kaiModel.ts';
import {
  MEMORY_SYSTEM_PROMPT, MEMORY_OUTPUT_FORMAT, buildMemoryUserContent, buildTranscript, needsSummary,
  parseMemoryOutput, parseStoredMessages, planFactWrites, type ExistingFact,
} from '../_shared/kaiMemoryWrite.ts';

const Body = z.object({
  conversationId: z.string().uuid().optional(),
  catchUp: z.boolean().optional(),
}).refine(b => !!b.conversationId || b.catchUp === true, { message: 'conversationId or catchUp is required' });

const CATCH_UP_LIMIT = 3;
const CATCH_UP_DAYS = 14;
const IDLE_MINUTES = 10;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }, auth: { persistSession: false },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.slice(7));
    if (authError || !user) return json({ error: 'unauthorized' }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) throw new Error('provider key missing');

    type Chat = { id: string; messages: unknown; updated_at: string | null; summarized_at: string | null; partner_profile_id: string | null };
    const columns = 'id, messages, updated_at, summarized_at, partner_profile_id';
    let chats: Chat[] = [];
    if (parsed.data.conversationId) {
      const { data, error } = await supabase.from('chat_conversations').select(columns).eq('user_id', user.id).eq('id', parsed.data.conversationId).maybeSingle();
      if (error) throw new Error(`chat read failed: ${error.message}`);
      if (data) chats = [data as Chat];
    } else {
      const now = Date.now();
      const { data, error } = await supabase.from('chat_conversations').select(columns).eq('user_id', user.id)
        .gte('updated_at', new Date(now - CATCH_UP_DAYS * 86_400_000).toISOString())
        .lte('updated_at', new Date(now - IDLE_MINUTES * 60_000).toISOString())
        .order('updated_at', { ascending: false }).limit(12);
      if (error) throw new Error(`chat read failed: ${error.message}`);
      chats = (data ?? []) as Chat[];
    }

    const results: Array<{ conversationId: string; status: string }> = [];
    let written = 0;
    for (const chat of chats) {
      const messages = parseStoredMessages(chat.messages);
      if (!needsSummary(messages.length, chat.updated_at, chat.summarized_at)) { results.push({ conversationId: chat.id, status: 'skipped' }); continue; }
      if (written >= CATCH_UP_LIMIT) { results.push({ conversationId: chat.id, status: 'deferred' }); continue; }
      written++;
      try {
        results.push({ conversationId: chat.id, status: await summarise(supabase, user.id, chat, messages, apiKey) });
      } catch (e) {
        console.error('[KAI MEMORY] failed:', e instanceof Error ? e.message : 'unknown error');
        results.push({ conversationId: chat.id, status: 'failed' });
      }
    }
    return json({ results });
  } catch (e) {
    console.error('[KAI MEMORY] error:', e instanceof Error ? e.message : 'unknown error');
    return json({ error: 'memory update failed' }, 500);
  }
});

async function summarise(
  // deno-lint-ignore no-explicit-any
  supabase: any, userId: string,
  chat: { id: string; updated_at: string | null; partner_profile_id: string | null },
  messages: Array<{ role: 'member' | 'kai'; content: string }>, apiKey: string,
): Promise<string> {
  let factQuery = supabase.from('relationship_patterns').select('id, pattern_type, pattern_description, frequency, conversation_ids').eq('user_id', userId).eq('is_resolved', false);
  factQuery = chat.partner_profile_id ? factQuery.eq('partner_profile_id', chat.partner_profile_id) : factQuery.is('partner_profile_id', null);
  const { data: existingRows, error: factsError } = await factQuery.limit(60);
  if (factsError) throw new Error(`facts read failed: ${factsError.message}`);
  const existing = (existingRows ?? []) as ExistingFact[];

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: KAI_MODEL_CONFIG.model,
      thinking: KAI_MODEL_CONFIG.request.thinking,
      output_config: { effort: 'low', format: MEMORY_OUTPUT_FORMAT },
      max_tokens: 900,
      system: MEMORY_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildMemoryUserContent(buildTranscript(messages), existing) }],
    }),
  });
  if (!response.ok) throw new Error(`provider ${response.status}`);
  const data = await response.json();
  const text = data.content?.find((b: { type: string; text?: string }) => b.type === 'text')?.text;
  const output = parseMemoryOutput(text);

  // Cost is recorded for the owner's reports. It is never a member message.
  const inputTokens = data.usage?.input_tokens || 0;
  const outputTokens = data.usage?.output_tokens || 0;
  const service = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { error: costError } = await service.from('user_token_usage').insert({
    user_id: userId, message_id: `memory:${chat.id}`, model: KAI_MODEL_CONFIG.model, input_tokens: inputTokens, output_tokens: outputTokens,
    estimated_cost: inputTokens * KAI_MODEL_CONFIG.inputCostPer1M + outputTokens * KAI_MODEL_CONFIG.outputCostPer1M,
  });
  if (costError) console.error('[KAI MEMORY] cost log failed:', costError.message);

  if (!output) throw new Error(`no usable summary (stop: ${data.stop_reason})`);

  const stamp = chat.updated_at || new Date().toISOString();
  const { error: summaryError } = await supabase.from('conversation_summaries').upsert({
    user_id: userId, conversation_id: chat.id, partner_profile_id: chat.partner_profile_id,
    summary_text: output.summary, key_topics: output.topics, conversation_count: 1, last_updated: stamp,
  }, { onConflict: 'user_id,conversation_id' });
  if (summaryError) throw new Error(`summary write failed: ${summaryError.message}`);

  const plan = planFactWrites(existing, output.facts, chat.id);
  // Lasting facts are written with the server key for the verified member only: members can read
  // their facts but cannot write them, so how often a pattern recurs cannot be forged.
  const now = new Date().toISOString();
  for (const u of plan.updates) {
    const { error } = await service.from('relationship_patterns').update({ pattern_description: u.pattern_description, frequency: u.frequency, conversation_ids: u.conversation_ids, last_seen: now }).eq('id', u.id).eq('user_id', userId);
    if (error) throw new Error(`fact update failed: ${error.message}`);
  }
  if (plan.inserts.length) {
    const { error } = await service.from('relationship_patterns').insert(plan.inserts.map(f => ({ ...f, user_id: userId, partner_profile_id: chat.partner_profile_id, first_seen: now, last_seen: now, context_snippets: [], is_resolved: false })));
    if (error) throw new Error(`fact insert failed: ${error.message}`);
  }

  // Marked with the version that was read, so a message sent meanwhile is picked up next time.
  const { error: markError } = await supabase.from('chat_conversations').update({ summarized_at: stamp }).eq('id', chat.id).eq('user_id', userId);
  if (markError) throw new Error(`mark failed: ${markError.message}`);
  console.log(`[KAI MEMORY] written facts_new=${plan.inserts.length} facts_seen_again=${plan.updates.length}`);
  return 'written';
}
