import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EMAIL_CODE_LENGTH, RESEND_COOLDOWN_SECONDS, cleanCode } from '@/lib/emailCode';

interface EmailCodeStepProps {
  /** Checks the code. Returns a message to show when it fails, or null when it worked. */
  onSubmitCode: (code: string) => Promise<string | null>;
  /** Sends a fresh code. Returns a message to show when it fails, or null when it was sent. */
  onResend: () => Promise<string | null>;
  onChangeEmail?: () => void;
  submitLabel?: string;
  inputId?: string;
}

/** The code box shared by sign-up, sign-in and the account page. One check at a time, however the code arrives. */
const EmailCodeStep = ({ onSubmitCode, onResend, onChangeEmail, submitLabel = 'verify', inputId = 'email-code' }: EmailCodeStepProps) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);
  const inFlight = useRef(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const submit = async (value: string) => {
    if (inFlight.current || value.length !== EMAIL_CODE_LENGTH) return;
    inFlight.current = true;
    setChecking(true);
    setError(null);
    setNotice(null);
    try {
      const message = await onSubmitCode(value);
      if (message) { setError(message); setCode(''); }
    } catch {
      setError('something went wrong. please try again.');
      setCode('');
    } finally {
      inFlight.current = false;
      setChecking(false);
    }
  };

  const handleChange = (raw: string) => {
    const value = cleanCode(raw);
    setCode(value);
    if (error) setError(null);
    // A full code, typed, pasted or filled by the phone, is checked straight away.
    if (value.length === EMAIL_CODE_LENGTH) void submit(value);
  };

  const resend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const message = await onResend();
      if (message) setError(message);
      else { setNotice('new code sent.'); setCooldown(RESEND_COOLDOWN_SECONDS); setCode(''); }
    } catch {
      setError('something went wrong. please try again.');
    } finally {
      setResending(false);
    }
  };

  const linkClass = 'inline-flex min-h-11 items-center text-sm text-coral-400 hover:text-coral-300 underline disabled:no-underline disabled:text-foreground/60';
  return (
    <form onSubmit={e => { e.preventDefault(); void submit(code); }} className="space-y-3" noValidate>
      <div className="space-y-1">
        <Label htmlFor={inputId} className="sr-only">{EMAIL_CODE_LENGTH}-digit code</Label>
        <Input
          id={inputId}
          name="one-time-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          autoFocus
          value={code}
          onChange={e => handleChange(e.target.value)}
          disabled={checking}
          placeholder={'•'.repeat(EMAIL_CODE_LENGTH)}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className="signup-choice-input email-code-input"
        />
      </div>
      <p id={`${inputId}-error`} role="alert" className={error ? 'text-sm text-red-300' : 'sr-only'}>{error}</p>
      <p role="status" className={notice ? 'text-sm text-foreground/80' : 'sr-only'}>{notice}</p>
      <Button type="submit" disabled={checking || code.length !== EMAIL_CODE_LENGTH} className="w-full signup-choice-submit">
        {checking ? 'checking...' : submitLabel}
      </Button>
      <div className="flex flex-wrap items-center justify-center gap-x-5">
        <button type="button" onClick={resend} disabled={cooldown > 0 || resending} className={linkClass}>
          {resending ? 'sending...' : cooldown > 0 ? `resend code in ${cooldown}s` : 'resend code'}
        </button>
        {onChangeEmail && (
          <button type="button" onClick={onChangeEmail} className={linkClass}>use a different email</button>
        )}
      </div>
    </form>
  );
};

export default EmailCodeStep;
