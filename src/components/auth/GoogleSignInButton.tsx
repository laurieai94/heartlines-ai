import { Button } from '@/components/ui/button';

// Restore only after Google is enabled and a real sign-in succeeds.
export const GOOGLE_SIGN_IN_ENABLED = false;

export default function GoogleSignInButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <Button type="button" onClick={onClick} disabled={disabled} className="w-full signup-choice-google">
    <svg viewBox="0 0 24 24" aria-hidden="true" className="!h-5 !w-5">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.23c1.89-1.74 2.99-4.3 2.99-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.61-2.41l-3.23-2.51c-.89.6-2.03.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.92A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.92V7.49H3.07A10 10 0 0 0 2 12c0 1.61.38 3.14 1.07 4.51l3.34-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59C7.2 7.72 9.4 5.96 12 5.96Z" />
    </svg>
    continue with google
  </Button>;
}