import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpModal from './SignUpModal';

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(), signIn: vi.fn(), google: vi.fn(), reset: vi.fn(),
  capacity: vi.fn(), session: vi.fn(), transfer: vi.fn(),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({
  signUp: mocks.signUp, signIn: mocks.signIn, signInWithGoogle: mocks.google,
  resetPassword: mocks.reset, resendVerification: vi.fn(),
}) }));
vi.mock('@/hooks/useTemporaryProfile', () => ({ useTemporaryProfile: () => ({ transferToUserAccount: mocks.transfer }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  rpc: () => ({ maybeSingle: mocks.capacity }), auth: { getSession: mocks.session },
} }));
vi.mock('@/utils/analytics', () => ({ logEvent: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  mocks.capacity.mockResolvedValue({ data: { waitlist_active: false }, error: null });
  mocks.signUp.mockResolvedValue({ error: null });
  mocks.google.mockResolvedValue({ error: null });
  mocks.session.mockResolvedValue({ data: { session: null } });
});
const open = () => render(<SignUpModal isOpen onClose={vi.fn()} blockingAction="chat" />);
const emailStep = () => {
  fireEvent.change(screen.getByLabelText('email'), { target: { value: 'fictional@example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'start chatting for free' }));
};
describe('Google and email sign-up', () => {
  it('only reveals the password on the first email step, without creating an account', () => {
    open();
    expect(screen.queryByLabelText('password')).toBeNull();
    emailStep();
    expect(screen.getByLabelText('password')).toHaveAttribute('autocomplete', 'new-password');
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
  it('keeps password requirements and waits for email verification after account creation', async () => {
    open(); emailStep();
    fireEvent.change(screen.getByLabelText('password'), { target: { value: 'weak' } });
    fireEvent.submit(screen.getByRole('button', { name: 'create account' }).closest('form')!);
    expect(mocks.signUp).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('password'), { target: { value: 'Synthetic1!' } });
    fireEvent.submit(screen.getByRole('button', { name: 'create account' }).closest('form')!);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'check your email!' })).toBeVisible());
    expect(mocks.signUp).toHaveBeenCalledTimes(1);
    expect(mocks.signUp).toHaveBeenCalledWith('fictional@example.com', 'Synthetic1!');
    expect(mocks.transfer).not.toHaveBeenCalled();
  });
  it('uses the existing Google sign-in without submitting email or password', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'continue with google' }));
    await waitFor(() => expect(mocks.google).toHaveBeenCalledTimes(1));
    expect(mocks.signUp).not.toHaveBeenCalled();
  });
  it('does not start Google authorization when the capacity read fails', async () => {
    mocks.capacity.mockResolvedValue({ data: null, error: new Error('unavailable') });
    open(); fireEvent.click(screen.getByRole('button', { name: 'continue with google' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'continue with google' })).toBeEnabled());
    expect(mocks.google).not.toHaveBeenCalled();
  });
  it('editing the email returns to the first step and clears the password', () => {
    open(); emailStep();
    fireEvent.change(screen.getByLabelText('password'), { target: { value: 'Synthetic1!' } });
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'other@example.com' } });
    expect(screen.queryByLabelText('password')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'start chatting for free' }));
    expect(screen.getByLabelText('password')).toHaveValue('');
  });
});