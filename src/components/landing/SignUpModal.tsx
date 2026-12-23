import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "react-router-dom";
import { Mail, Eye, EyeOff, ArrowLeft, CheckCircle, X, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import GoogleSignInButton, { GOOGLE_SIGN_IN_ENABLED } from "@/components/auth/GoogleSignInButton";
import { useTemporaryProfile } from "@/hooks/useTemporaryProfile";
import { toast } from "sonner";
import { logEvent } from "@/utils/analytics";
import { validatePasswordPolicy, getPasswordPolicyText } from "@/utils/passwordPolicy";
import HeartlinesWordmark from "@/components/brand/HeartlinesWordmark";
import flipPhone from "@/assets/flip-phone.svg";
interface SignUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  blockingAction?: string;
  initialMode?: 'signUp' | 'signIn';
}
const SignUpModal = ({
  isOpen,
  onClose,
  blockingAction,
  initialMode = 'signUp'
}: SignUpModalProps) => {
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signUp');
  const [emailStepComplete, setEmailStepComplete] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showVerificationState, setShowVerificationState] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const {
    signUp,
    signIn,
    signInWithGoogle,
    resendVerification,
    resetPassword
  } = useAuth();
  const {
    transferToUserAccount
  } = useTemporaryProfile();

  // Cooldown timer effect
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => {
        setResendCooldown(resendCooldown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);
  // Reaching the chat with a finished profile is the moment sign-up is offered.
  const fromChat = blockingAction === 'chat';
  const afterSignUpPath = fromChat ? '/coach' : '/profile';
  const getActionMessage = () => {
    switch (blockingAction) {
      case 'chat':
        return "create your free account to save your profile and start chatting.";
      case 'practice':
        return "ready to practice real conversations? create your free account to unlock conversation simulations.";
      case 'actions':
        return "let's turn insights into action. create your free account to access personalized relationship tools.";
      default:
        return "ready to get started with kai? create your free account to save your profile and unlock your tools.";
    }
  };
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!emailStepComplete) {
      setEmail(email.trim());
      setEmailStepComplete(true);
      return;
    }
    // Validate password policy for sign-up only
    if (isSignUp) {
      const passwordValidation = validatePasswordPolicy(password);
      if (!passwordValidation.isValid) {
        toast.error(passwordValidation.message);
        return;
      }
    }
    
    setLoading(true);
    try {
      let result;
      if (isSignUp) {
        // The waitlist takes over sign-up whenever it is on.
        const { data: capacity } = await supabase.rpc('get_public_waitlist_status').maybeSingle();
        if ((capacity as any)?.waitlist_active) {
          window.location.href = '/signup';
          return;
        }
        result = await signUp(email.trim(), password);
      } else {
        result = await signIn(email.trim(), password);
      }
      if (result.error) {
        if (/WAITLIST_ACTIVE|SIGNUP_CAP_REACHED/.test(result.error.message || '') || result.error.name === 'SignupCapReached') {
          window.location.href = '/signup';
          return;
        }
        toast.error(result.error.message);
      } else {
        if (isSignUp) {
          // Check if user is immediately signed in (no email verification required)
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            // User is signed in immediately, transfer data and redirect
            await transferToUserAccount();
            onClose();
            window.location.href = afterSignUpPath;
          } else {
            // No session, show verification state
            setShowVerificationState(true);
            toast.success("Check your email to verify your account!");
          }
        } else {
          // Transfer temporary profile data and close for sign-ins
          await transferToUserAccount();
          onClose();
        }
      }
    } catch (error: any) {
      toast.error(error.message || "An error occurred");
    } finally {
      setLoading(false);
    }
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

  const handleResendVerification = async () => {
    if (resendCooldown > 0 || !email) return;
    
    setResendLoading(true);
    try {
      const result = await resendVerification(email);
      if (result.error) {
        toast.error(result.error.message);
      } else {
        toast.success("Verification email sent!");
        setResendCooldown(60); // 60-second cooldown
        logEvent("Auth:VerificationSent", { email });
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to resend verification");
    } finally {
      setResendLoading(false);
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
        logEvent("Auth:PasswordResetSent", { email });
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };
  const emailValid = email.includes('@');
  const passwordValid = isSignUp ? validatePasswordPolicy(password).isValid : password.length >= 6;
  const heading = showVerificationState ? "check your email!"
    : showForgotPassword ? (resetEmailSent ? "check your email" : "reset password")
    : isSignUp ? "let's talk about it." : "welcome back";
  const subheading = showVerificationState
    ? "we've sent you a verification link. click it to activate your account."
    : showForgotPassword
    ? (resetEmailSent ? "we've sent a password reset link to your email." : "enter your email and we'll send you a reset link.")
    : isSignUp
    ? fromChat ? "whatever's on your mind, talk it through with kai." : getActionMessage()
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

            {showVerificationState ? (
              <div className="text-center space-y-3">
                <div className="auth-brand-emblem"><Mail className="h-6 w-6" aria-hidden="true" /></div>
                <p className="text-foreground/80 text-sm">
                  didn't get it? check your spam folder or ask for a new one.
                </p>
                <Button
                  onClick={handleResendVerification}
                  disabled={resendCooldown > 0 || resendLoading}
                  variant="ghost"
                  className="auth-brand-secondary w-full"
                >
                  <Mail className="w-4 h-4 mr-2" />
                  {resendLoading ? 'sending...' : resendCooldown > 0 ? `resend in ${resendCooldown}s` : 'resend email'}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVerificationState(false);
                    setIsSignUp(false);
                  }}
                  className={`inline-flex min-h-11 items-center text-sm ${linkClass}`}
                >
                  back to sign in
                </button>
              </div>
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
                {GOOGLE_SIGN_IN_ENABLED && !emailStepComplete && <>
                  <GoogleSignInButton onClick={handleGoogleAuth} disabled={loading} />
                  <div className="my-5 flex items-center gap-3 text-white/60 text-sm" aria-hidden="true">
                    <span className="h-px flex-1 bg-white/25" />or<span className="h-px flex-1 bg-white/25" />
                  </div>
                </>}
                <form onSubmit={handleEmailAuth} method="post" className="space-y-3" autoComplete="on">
                  <div className="space-y-1">
                    <Label htmlFor="email" className={emailStepComplete ? "text-white text-sm" : "sr-only"}>email</Label>
                    <div className="relative">
                      <Input
                        id="email"
                        name={isSignUp ? "email" : "username"}
                        type="email"
                        autoComplete={isSignUp ? "email" : "username"}
                        inputMode="email"
                        value={email}
                        onChange={e => { const value = e.target.value; setEmail(value); setEmailStepComplete(value.includes("@")); if (!value.includes("@")) setPassword(""); }}
                        placeholder="your email address"
                        className={`signup-choice-input ${emailValid ? "pr-12" : ""}`}
                        required
                      />
                      {emailValid && <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-400" />}
                    </div>
                  </div>

                  {emailStepComplete && <div className="space-y-1">
                    <Label htmlFor="password" className="text-white text-sm">password</Label>
                    <div className="space-y-2">
                      <div className="relative">
                        <Input
                          id="password"
                          name={isSignUp ? "new-password" : "password"}
                          type={showPassword ? "text" : "password"}
                          autoComplete={isSignUp ? "new-password" : "current-password"}
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          placeholder="keep it secret"
                          pattern={isSignUp ? "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$" : undefined}
                          title={isSignUp ? getPasswordPolicyText() : undefined}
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
                      {isSignUp && (
                        <p className="text-xs text-white/60 leading-tight">
                          {getPasswordPolicyText()}
                        </p>
                      )}
                    </div>
                    {!isSignUp && (
                      <div className="text-left">
                        <button type="button" onClick={() => setShowForgotPassword(true)} className={`text-xs ${linkClass}`}>
                          locked out?
                        </button>
                      </div>
                    )}
                  </div>}

                  <Button type="submit" disabled={loading} className="w-full signup-choice-submit">
                    {loading ? 'processing...' : !emailStepComplete ? (isSignUp ? 'continue for free' : 'continue with email') : isSignUp ? 'create account' : 'sign in'}
                    {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </Button>
                </form>

                {isSignUp && (
                  <p className="mt-2.5 text-center text-[13px] text-foreground/75">we'll email you a link to confirm your account.</p>
                )}

                <div className="mt-3 text-center">
                  <p className="text-foreground/75 text-[13px]">
                    {isSignUp ? 'already have an account?' : 'need an account?'}
                    {' '}
                    <button type="button" onClick={() => { setIsSignUp(!isSignUp); setEmailStepComplete(false); setPassword(""); }} className={`${linkClass} font-medium`}>
                      {isSignUp ? 'sign in' : 'sign up'}
                    </button>
                  </p>
                  {isSignUp && (
                    <p className="mt-2 text-xs leading-relaxed text-foreground/65">
                      by continuing you agree to our{' '}
                      <Link to="/terms" className="underline underline-offset-2 hover:text-foreground">terms</Link>
                      . read our{' '}
                      <Link to="/privacy-and-security" className="underline underline-offset-2 hover:text-foreground">privacy policy</Link>
                      .
                    </p>
                  )}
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
