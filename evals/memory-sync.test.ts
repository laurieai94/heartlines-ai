/** Actual browser sync helper with a mocked network and sessionStorage. Does not prove deployed saving or billing. */
import { beforeEach, describe, expect, mock, test } from 'bun:test';
const requests: Array<{ name: string; body: unknown }> = [];
let invokeImpl = async (_name: string, _opts: any): Promise<any> => ({ data: { results: [{ status: 'written' }] }, error: null });
mock.module('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: async (name: string, opts: any) => { requests.push({ name, body: opts.body }); return invokeImpl(name, opts); } } } }));
const values = new Map<string,string>();
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (k: string) => values.get(k) || null, setItem: (k: string,v: string) => values.set(k,v), removeItem: (k: string) => values.delete(k) } });
const { catchUpMemory, syncConversationMemory, MEMORY_IDLE_MS } = await import('../src/utils/memorySync');
beforeEach(() => { requests.length = 0; values.clear(); invokeImpl = async () => ({ data: { results: [{ status: 'written' }] }, error: null }); });
describe('actual client memory helper with fixture network', () => {
  test('only a conversation id is sent; no transcript or member message call', async () => {
    expect(await syncConversationMemory('fixture-chat')).toBe(true);
    expect(requests).toEqual([{ name: 'kai-memory', body: { conversationId: 'fixture-chat' } }]);
  });
  test('empty id does not request a memory write', async () => {
    expect(await syncConversationMemory(null)).toBe(false); expect(requests).toHaveLength(0);
  });
  test('concurrent duplicate requests are blocked', async () => {
    let finish!: (x: any) => void;
    invokeImpl = () => new Promise(resolve => { finish = resolve; });
    const first = syncConversationMemory('fixture-chat');
    expect(await syncConversationMemory('fixture-chat')).toBe(false);
    finish({ data: { results: [{ status: 'written' }] }, error: null });
    expect(await first).toBe(true); expect(requests).toHaveLength(1);
  });
  test('a failed write releases the in-flight lock for a later request', async () => {
    invokeImpl = async () => ({ error: new Error('fixture failure') });
    expect(await syncConversationMemory('fixture-chat')).toBe(false);
    invokeImpl = async () => ({ data: { results: [{ status: 'written' }] }, error: null });
    expect(await syncConversationMemory('fixture-chat')).toBe(true); expect(requests).toHaveLength(2);
  });
  test('catch-up runs once per browser session even if the first request fails', async () => {
    invokeImpl = async () => ({ error: new Error('fixture failure') });
    expect(await catchUpMemory()).toBe(false);
    invokeImpl = async () => ({ data: { results: [{ status: 'written' }] }, error: null });
    expect(await catchUpMemory()).toBe(false); expect(requests).toHaveLength(1);
    expect(requests[0]).toEqual({ name: 'kai-memory', body: { catchUp: true } });
  });
  test('a new browser session permits catch-up again; idle interval is ten minutes', async () => {
    expect(await catchUpMemory()).toBe(true); expect(await catchUpMemory()).toBe(false);
    values.clear(); expect(await catchUpMemory()).toBe(true);
    expect(requests).toHaveLength(2); expect(MEMORY_IDLE_MS).toBe(600000);
  });
});
