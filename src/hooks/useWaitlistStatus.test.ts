import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWaitlistStatus } from './useWaitlistStatus';

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), maybeSingle: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: mocks }));

describe('public waitlist status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockReturnValue({ maybeSingle: mocks.maybeSingle });
  });

  it('keeps the waitlist gate available without reading internal launch settings', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { waitlist_active: true, waitlist_message: 'join the waitlist' }, error: null });
    const { result } = renderHook(() => useWaitlistStatus());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.waitlistActive).toBe(true);
    expect(result.current.waitlistMessage).toBe('join the waitlist');
    expect(mocks.rpc).toHaveBeenCalledWith('get_public_waitlist_status');
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it('allows normal sign-up when the public status says capacity is open', async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { waitlist_active: false, waitlist_message: null }, error: null });
    const { result } = renderHook(() => useWaitlistStatus());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.waitlistActive).toBe(false);
    expect(result.current.waitlistMessage).toBeNull();
  });
});