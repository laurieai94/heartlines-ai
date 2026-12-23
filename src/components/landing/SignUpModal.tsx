import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, ArrowLeft, CheckCircle, X, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import GoogleSignInButton, { GOOGLE_SIGN_IN_ENABLED } from "@/components/auth/GoogleSignInButton";
import { useTemporaryProfile } from "@/hooks/useTemporaryProfile";
import { toast } from "sonner";
import { logEvent } from "@/utils/analytics";
import EmailCodeStep from "@/components/auth/EmailCodeStep";
import { EMAIL_CODE_LENGTH, emailCodeError, isBrandNewMember, recordCodeSignIn } from "@/lib/emailCode";
import HeartlinesWordmark from "@/components/brand/HeartlinesWordmark";
import flipPhone from "@/assets/flip-phone.svg";
interface SignUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockingAction?: string;
  initialMode?: 'signUp' | 'signIn';
}
// The waitlist page is taking over, so no code was sent.
const LEAVING = 'leaving';

const SignUpModal = ({
  isOpen,
  onClose,
  blockingAction,
  initialMode = 'signUp'
}: SignUpModalProps) => {
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signUp');
  // Returning members can still choose their password; everyone else gets an emailed code.
  const [usePassword, setUsePassword] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const {
    signIn,
    signInWithGoogle,
    sendEmailCode,
    verifyEmailCode,
    resetPassword
  } = useAuth();
  const {
    transferToUserAccount
  } = useTemporaryProfile();

  // Reaching the chat with a finished profile is the moment sign-up is offered.
  const fromChat = blockingAction === 'chat';
  const afterSignUpPath = fromChat ? '/coach' : '/profile';
  const passwordSignIn = !isSignUp && usePassword;

  /** Sends the code. Returns a message when it could not be sent. The waitlist takes over whenever it is on. */
  const requestCode = async (): Promise<string | null> => {
    const { data: capacity, error: capacityError } = await supabase.rpc('get_public_waitlist_status').maybeSingle();
    const waitlistActive = !!(capacity as any)?.waitlist_active;
    if (isSignUp && waitlistActive) {
      window.location.href = '/signup';
      return LEAVING;
    }
    // Sign-in opens new accounts too, unless the waitlist is on or its state is unknown.
    const { error } = await sendEmailCode(email.trim(), isSignUp || (!waitlistActive && !capacityError));
    if (!error) return null;
    if (/WAITLIST_ACTIVE|SIGNUP_CAP_REACHED/.test(error.message || '')) {
      window.location.href = '/signup';
      return LEAVING;
    }
    return emailCodeError(error);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || !email.includes('@')) return;
    setLoading(true);
    try {
      if (passwordSignIn) {
        const result = await signIn(email.trim(), password);
        if (result.error) {
          toast.error(result.error.message);
        } else {
          await transferToUserAccount();
          onClose();
        }
        return;
      }
      const message = await requestCode();
      if (message === LEAVING) return;
      if (message) toast.error(message);
      else { setEmail(email.trim()); setCodeSent(true); }
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCode = async (code: string): Promise<string | null> => {
    const { error, user } = await verifyEmailCode(email.trim(), code);
    if (error || !user) return emailCodeError(error ?? { message: 'invalid' });
    recordCodeSignIn(user);
    try {
      await transferToUserAccount();
    } catch {
      // The answers stay on this device and move in on the next visit.
    }
    onClose();
    if (isSignUp || isBrandNewMember(user)) window.location.href = afterSignUpPath;
    return null;
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
    try {
      if (isSignUp) {
        const { data: capacity, error } = await supabase.rpc('get_public_waitlist_status').maybeSingle();
        if (error) throw error;
        if ((capacity as any)?.waitlist_active) {
          window.location.href = '/signup';
          return;
        }
      }
      const result = await signInWithGoogle();
      if (result.error) toast.error(result.error.message);
    } catch (error: any) {
      toast.error(error.message || "couldn't continue with google. try email instead.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    setLoading(true);
    try {
      const result = await resetPassword(email);
      if (result.error) {
        toast.error(result.error.message);
      } else {
        setResetEmailSent(true);
        toast.success("Password reset email sent!");
        logEvent("Auth:PasswordResetSent");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };
  const emailValid = email.includes('@');
  const passwordValid = password.length >= 6;
  const heading = codeSent ? "check your email"
    : showForgotPassword ? (resetEmailSent ? "check your email" : "reset password")
    : isSignUp ? "let's talk about it." : "welcome back";
  const subheading = codeSent
    ? `enter the ${EMAIL_CODE_LENGTH}-digit code we sent to ${email}.`
    : showForgotPassword
    ? (resetEmailSent ? "we've sent a password reset link to your email." : "enter your email and we'll send you a reset link.")
    : isSignUp
    ? "just your email. no password needed."
    : "pick up right where you left off with kai.";
  const linkClass = "text-coral-400 hover:text-coral-300 underline";
  return <Dialog open={isOpen} onOpenChange={onClose}>
      {/* Same card, fields and button as the sign-up page. Only the card shows, and over the chat the backdrop stays light so Kai's screen is visible. */}
      <DialogContent
        overlayClassName={fromChat ? "bg-burgundy-900/50" : undefined}
        className="sm:max-w-[460px] max-w-[92vw] h-fit max-h-[calc(100dvh-32px)] overflow-y-auto p-0 gap-0 !bg-transparent ![background-image:none] !backdrop-filter-none !border-0 shadow-none mx-auto [&>button]:hidden"
      >
        <div className="relative rounded-[20px] bg-burgundy-800 shadow-2xl shadow-black/40">
          <div className="questionnaire-card signup-choice-card signup-modal-card px-5 pb-5 pt-4 sm:px-7 sm:pb-7 sm:pt-5">
            <div className="text-center pt-6 mb-5">
              <div className="mb-3 flex items-center justify-center gap-2">
                <img src={flipPhone} alt="" aria-hidden="true" className="h-7 w-7 object-contain" />
                <HeartlinesWordmark size="sm" className="text-foreground" />
              </div>
              <DialogTitle className="font-playfair text-[28px] sm:text-[32px] font-normal leading-tight tracking-tight text-foreground mb-1.5">
                {heading}
              </DialogTitle>
              <DialogDescription className="text-foreground/80 text-[15px] leading-snug">
                {subheading}
              </DialogDescription>
            </div>

            {codeSent ? (
              <EmailCodeStep
                onSubmitCode={handleCode}
                onResend={async () => { const message = await requestCode(); return message === LEAVING ? null : message; }}
                onChangeEmail={() => setCodeSent(false)}
              />
            ) : showForgotPassword ? (
              resetEmailSent ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setResetEmailSent(false);
                      setIsSignUp(false);
                    }}
                    className={`text-xs ${linkClass}`}
                  >
                    back to sign in
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="reset-email" className="text-white text-sm">email</Label>
                    <Input
                      id="reset-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="drop your email"
                      required
                    />
                  </div>

                  <Button type="submit" disabled={loading} className="w-full questionnaire-button-primary py-2 text-sm">
                    {loading ? 'sending...' : 'send reset link'}
                  </Button>

                  <Button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    variant="ghost"
                    className="w-full text-white/60 hover:text-white/80 hover:bg-white/5 text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    back to sign in
                  </Button>
                </form>
              )
            ) : (
              <>
                {GOOGLE_SIGN_IN_ENABLED && !passwordSignIn && <>
                  <GoogleSignInButton onClick={handleGoogleAuth} disabled={loading} />
                  <div className="my-5 flex items-center gap-3 text-white/60 text-sm" aria-hidden="true">
                    <span className="h-px flex-1 bg-white/25" />or<span className="h-px flex-1 bg-white/25" />
                  </div>
                </>}
                <form onSubmit={handleEmailAuth} method="post" className="space-y-3" autoComplete="on">
                  <div className="space-y-1">
                    <Label htmlFor="email" className={passwordSignIn ? "text-white text-sm" : "sr-only"}>email</Label>
                    <div className="relative">
                      <Input
                        id="email"
                        name={isSignUp ? "email" : "username"}
                        type="email"
                        autoComplete={isSignUp ? "email" : "username"}
                        inputMode="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="your email address"
                        className={`signup-choice-input ${emailValid ? "pr-12" : ""}`}
                        required
                      />
                      {emailValid && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-400" />}
                    </div>
                  </div>

                  {passwordSignIn && <div className="space-y-1">
                    <Label htmlFor="password" className="text-white text-sm">password</Label>
                    <div className="space-y-2">
                      <div className="relative">
                        <Input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="keep it secret"
                          className={`signup-choice-input ${passwordValid ? 'pr-20' : 'pr-12'}`}
                          required
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className={`absolute ${passwordValid ? 'right-8' : 'right-0'} top-0 h-full px-3 text-white/60 hover:text-white hover:bg-transparent`}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        {passwordValid && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-400" />}
                      </div>
                    </div>
                    <div className="text-left">
                      <button type="button" onClick={() => setShowForgotPassword(true)} className={`text-xs ${linkClass}`}>
                        locked out?
                      </button>
                    </div>
                  </div>}

                  <Button type="submit" disabled={loading} className="w-full signup-choice-submit">
                    {loading ? 'processing...' : passwordSignIn ? 'sign in' : isSignUp ? 'continue for free' : 'email me a code'}
                    {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </Button>
                </form>

                {!passwordSignIn && (
                  <p className="mt-2.5 text-center text-[13px] text-foreground/75">we'll email you a sign-in code.</p>
                )}
                {!isSignUp && (
                  <div className="text-center">
                    <button type="button" onClick={() => { setUsePassword(!usePassword); setPassword(""); }} className={`inline-flex min-h-11 items-center text-[13px] ${linkClass}`}>
                      {usePassword ? 'email me a code instead' : 'use a password instead'}
                    </button>
                  </div>
                )}

                <div className="mt-3 text-center">
                  <p className="text-foreground/75 text-[13px]">
                    {isSignUp ? 'already have an account?' : 'need an account?'}
                    {' '}
                    <button type="button" onClick={() => { setIsSignUp(!isSignUp); setUsePassword(false); setPassword(""); }} className={`${linkClass} font-medium`}>
                      {isSignUp ? 'sign in' : 'sign up'}
                    </button>
                  </p>
                </div>
              </>
            )}
          </div>

          <DialogClose
            aria-label="Close"
            className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-foreground/75 hover:text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/60"
          >
            <X className="h-4 w-4" />
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>;
};
export default SignUpModal;
