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
vi.mock('react-router-dom', () => ({ Link: ({ to, children, ...rest }: any) => <a href={to} {...rest}>{children}</a> }));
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
};
describe('Google and email sign-up', () => {
  it('reveals the password as soon as the email contains an at-sign without creating an account', () => {
    open();
    expect(screen.queryByLabelText('password')).toBeNull();
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'fictional' } });
    expect(screen.queryByLabelText('password')).toBeNull();
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'fictional@' } });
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
  it('hides Google sign-in while the provider is unavailable and keeps email available', () => {
    open();
    expect(screen.queryByRole('button', { name: 'continue with google' })).toBeNull();
    expect(screen.getByLabelText('email')).toBeVisible();
    expect(screen.getByRole('button', { name: 'continue for free' })).toBeEnabled();
    expect(mocks.google).not.toHaveBeenCalled();
  });
  it('describes the real email step and never promises a password-free or code sign-in', () => {
    open();
    expect(screen.getByText("we'll email you a link to confirm your account.")).toBeVisible();
    expect(screen.queryByText(/no password|sign-in code|sign-in link/)).toBeNull();
    expect(screen.getByRole('link', { name: 'terms' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('href', '/privacy-and-security');
    expect(screen.getByRole('button', { name: 'sign in' })).toBeVisible();
  });
  it('keeps the password while completing the email and clears it when the at-sign is removed', () => {
    open(); emailStep();
    fireEvent.change(screen.getByLabelText('password'), { target: { value: 'Synthetic1!' } });
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'other@example.com' } });
    expect(screen.getByLabelText('password')).toHaveValue('Synthetic1!');
    fireEvent.change(screen.getByLabelText('email'), { target: { value: 'other' } });
    expect(screen.queryByLabelText('password')).toBeNull();
    emailStep();
    expect(screen.getByLabelText('password')).toHaveValue('');
  });
});