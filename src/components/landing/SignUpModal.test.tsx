import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpModal from './SignUpModal';

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(), google: vi.fn(), reset: vi.fn(), sendCode: vi.fn(), verifyCode: vi.fn(),
  capacity: vi.fn(), transfer: vi.fn(),
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({
  signIn: mocks.signIn, signInWithGoogle: mocks.google, resetPassword: mocks.reset,
  sendEmailCode: mocks.sendCode, verifyEmailCode: mocks.verifyCode,
}) }));
vi.mock('@/hooks/useTemporaryProfile', () => ({ useTemporaryProfile: () => ({ transferToUserAccount: mocks.transfer }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: () => ({ maybeSingle: mocks.capacity }) } }));
vi.mock('@/lib/igEntry', () => ({ signupAttribution: () => ({}) }));
vi.mock('@/utils/analytics', () => ({ logEvent: vi.fn() }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const returningMember = { id: 'synthetic-member', created_at: '2026-01-01T00:00:00Z' };
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.capacity.mockResolvedValue({ data: { waitlist_active: false }, error: null });
  mocks.sendCode.mockResolvedValue({ error: null });
  mocks.verifyCode.mockResolvedValue({ error: null, user: returningMember });
  mocks.signIn.mockResolvedValue({ error: null });
  mocks.google.mockResolvedValue({ error: null });
});
const onClose = vi.fn();
const open = (mode: 'signUp' | 'signIn' = 'signUp') => render(<SignUpModal isOpen onClose={onClose} blockingAction="chat" initialMode={mode} />);
const typeEmail = () => fireEvent.change(screen.getByLabelText('email'), { target: { value: 'fictional@example.com' } });
const sendCode = async (button: string) => {
  typeEmail();
  fireEvent.submit(screen.getByRole('button', { name: button }).closest('form')!);
  await waitFor(() => expect(screen.getByLabelText('6-digit code')).toBeVisible());
};

describe('sign-up and sign-in with an emailed code', () => {
  it('asks a new visitor for an email only and says a sign-in code is coming', () => {
    open();
    expect(screen.getByText('just your email. no password needed.')).toBeVisible();
    expect(screen.getByText("we'll email you a sign-in code.")).toBeVisible();
    typeEmail();
    expect(screen.queryByLabelText('password')).toBeNull();
    expect(screen.queryByText(/confirm your account|sign-in link/)).toBeNull();
    expect(mocks.sendCode).not.toHaveBeenCalled();
  });
  it('sends one code, then signs the visitor in when the code is accepted and keeps their answers', async () => {
    open();
    await sendCode('continue for free');
    expect(mocks.sendCode).toHaveBeenCalledTimes(1);
    expect(mocks.sendCode).toHaveBeenCalledWith('fictional@example.com', true);
    expect(screen.getByText('enter the 6-digit code we sent to fictional@example.com.')).toBeVisible();
    fireEvent.change(screen.getByLabelText('6-digit code'), { target: { value: '123456' } });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.verifyCode).toHaveBeenCalledTimes(1);
    expect(mocks.verifyCode).toHaveBeenCalledWith('fictional@example.com', '123456');
    expect(mocks.transfer).toHaveBeenCalledTimes(1);
  });
  it('keeps the visitor on the code screen when the code is wrong or expired', async () => {
    mocks.verifyCode.mockResolvedValue({ error: { message: 'Token has expired or is invalid' }, user: null });
    open();
    await sendCode('continue for free');
    fireEvent.change(screen.getByLabelText('6-digit code'), { target: { value: '000000' } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/didn't work or has expired/));
    expect(onClose).not.toHaveBeenCalled();
    expect(mocks.transfer).not.toHaveBeenCalled();
  });
  it('lets the visitor go back and use a different email', async () => {
    open();
    await sendCode('continue for free');
    fireEvent.click(screen.getByRole('button', { name: 'use a different email' }));
    expect(screen.getByLabelText('email')).toHaveValue('fictional@example.com');
    expect(screen.queryByLabelText('6-digit code')).toBeNull();
  });
  it('sends no code and hands over to the waitlist when the waitlist is on', async () => {
    mocks.capacity.mockResolvedValue({ data: { waitlist_active: true }, error: null });
    open(); typeEmail();
    fireEvent.submit(screen.getByRole('button', { name: 'continue for free' }).closest('form')!);
    await waitFor(() => expect(mocks.capacity).toHaveBeenCalled());
    expect(mocks.sendCode).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('6-digit code')).toBeNull();
  });
  it('gives a returning member a code by default and still lets them sign in with a password', async () => {
    open('signIn');
    expect(screen.getByRole('button', { name: 'email me a code' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'use a password instead' }));
    expect(screen.getByLabelText('email')).toHaveAttribute('autocomplete', 'username');
    expect(screen.getByLabelText('password')).toHaveAttribute('autocomplete', 'current-password');
    typeEmail();
    fireEvent.change(screen.getByLabelText('password'), { target: { value: 'Synthetic1!' } });
    fireEvent.submit(screen.getByRole('button', { name: 'sign in' }).closest('form')!);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.signIn).toHaveBeenCalledWith('fictional@example.com', 'Synthetic1!');
    expect(mocks.sendCode).not.toHaveBeenCalled();
  });
  it('hides Google sign-in while the provider is unavailable and keeps email available', () => {
    open();
    expect(screen.queryByRole('button', { name: 'continue with google' })).toBeNull();
    expect(screen.getByRole('button', { name: 'continue for free' })).toBeEnabled();
    expect(mocks.google).not.toHaveBeenCalled();
  });
});
