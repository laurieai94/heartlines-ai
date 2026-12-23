import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EmailCodeStep from './EmailCodeStep';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const box = () => screen.getByLabelText('6-digit code');

describe('emailed code box', () => {
  it('is set up for phone autofill and checks a pasted full code once', async () => {
    let finish: (value: string | null) => void = () => {};
    const onSubmitCode = vi.fn(() => new Promise<string | null>(resolve => { finish = resolve; }));
    render(<EmailCodeStep onSubmitCode={onSubmitCode} onResend={vi.fn()} />);
    expect(box()).toHaveAttribute('autocomplete', 'one-time-code');
    expect(box()).toHaveAttribute('inputmode', 'numeric');
    fireEvent.change(box(), { target: { value: '123 456' } });
    fireEvent.submit(box().closest('form')!);
    fireEvent.submit(box().closest('form')!);
    expect(onSubmitCode).toHaveBeenCalledTimes(1);
    expect(onSubmitCode).toHaveBeenCalledWith('123456');
    await act(async () => { finish(null); });
  });
  it('does not check an incomplete code and offers verify as the fallback', () => {
    const onSubmitCode = vi.fn();
    render(<EmailCodeStep onSubmitCode={onSubmitCode} onResend={vi.fn()} />);
    fireEvent.change(box(), { target: { value: '12345' } });
    expect(screen.getByRole('button', { name: 'verify' })).toBeDisabled();
    expect(onSubmitCode).not.toHaveBeenCalled();
  });
  it('shows a clear error for a wrong code and lets the member try again', async () => {
    const onSubmitCode = vi.fn().mockResolvedValue("that code didn't work or has expired. check it, or ask for a new one.");
    render(<EmailCodeStep onSubmitCode={onSubmitCode} onResend={vi.fn()} />);
    fireEvent.change(box(), { target: { value: '000000' } });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/didn't work or has expired/));
    expect(box()).toHaveValue('');
    expect(box()).toBeEnabled();
  });
  it('holds resend for a minute, then sends once and starts the wait again', async () => {
    vi.useFakeTimers();
    const onResend = vi.fn().mockResolvedValue(null);
    render(<EmailCodeStep onSubmitCode={vi.fn()} onResend={onResend} onChangeEmail={vi.fn()} />);
    const resend = () => screen.getByRole('button', { name: /resend code/ });
    expect(resend()).toBeDisabled();
    fireEvent.click(resend());
    expect(onResend).not.toHaveBeenCalled();
    for (let second = 0; second < 60; second++) await act(async () => { vi.advanceTimersByTime(1000); });
    expect(resend()).toBeEnabled();
    await act(async () => { fireEvent.click(resend()); });
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(resend()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'use a different email' })).toBeVisible();
  });
});
