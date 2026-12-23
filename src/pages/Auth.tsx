import { useState, useEffect } from 'react';
import GoogleSignInButton, { GOOGLE_SIGN_IN_ENABLED } from '@/components/auth/GoogleSignInButton';
import { Navigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Eye, EyeOff, ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { logEvent } from '@/utils/analytics';
import EmailCodeStep from '@/components/auth/EmailCodeStep';
import { EMAIL_CODE_LENGTH, emailCodeError, isBrandNewMember, recordCodeSignIn } from '@/lib/emailCode';
import { hasCompleteGuestProfile } from '@/lib/guestProfile';
import { BRAND } from '@/branding';
import { preloadCriticalImages } from '@/utils/imageOptimizer';
import PhoneLockup from '@/components/brand/PhoneLockup';
import { listenForAuthSuccess } from '@/utils/authChannel';
import { toast } from '@/components/ui/sonner';
import { useKeyboardDetection } from '@/hooks/useKeyboardDetection';
import WaitlistForm from '@/components/auth/WaitlistForm';
import { useWaitlistStatus } from '@/hooks/useWaitlistStatus';

// The waitlist form took over, so no code was sent.
const WAITLISTED = 'waitlisted';

const Auth = () => {
  const {
    user,
    loading,
    signIn,
    signInWithGoogle,
    sendEmailCode,
    verifyEmailCode,
    resetPassword
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [isSignUp, setIsSignUp] = useState(true);
  // Returning members can still choose their password; everyone else gets an emailed code.
  const [usePassword, setUsePassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const [isVerifiedFlow, setIsVerifiedFlow] = useState(false);
  const [showWaitlist, setShowWaitlist] = useState(false);
  const [waitlistMessage, setWaitlistMessage] = useState<string | undefined>();
  const isKeyboardVisible = useKeyboardDetection();
  const { waitlistActive, waitlistMessage: initialWaitlistMessage, loading: waitlistLoading, checkWaitlistStatus } = useWaitlistStatus();

  // Show waitlist immediately if active on page load
  useEffect(() => {
    if (!waitlistLoading && waitlistActive && isSignUp) {
      setWaitlistMessage(initialWaitlistMessage || undefined);
      setShowWaitlist(true);
    }
  }, [waitlistLoading, waitlistActive, initialWaitlistMessage, isSignUp]);

  // Check for mode parameter and route path on mount
  useEffect(() => {
    // Check route path first
    if (location.pathname === '/signin') {
      setIsSignUp(false);
    } else if (location.pathname === '/signup') {
      setIsSignUp(true);
    } else {
      // Fallback to URL parameters for /auth route
      const mode = searchParams.get('mode');
      if (mode === 'signin') {
        setIsSignUp(false);
      }
    }
    
    // Check for verified email flow
    const verified = searchParams.get('verified');
    
    if (verified === 'true') {
      setIsVerifiedFlow(true);
      setIsSignUp(false); // We're in sign-in mode
      
      // Auto-focus email field after a brief delay
      setTimeout(() => {
        const emailInput = document.getElementById('email') as HTMLInputElement;
        if (emailInput) {
          emailInput.focus();
        }
      }, 300);
    } else {
      // Check if user just confirmed their email
      const confirmed = searchParams.get('confirmed');
      const expired = searchParams.get('expired');
      
      if (confirmed === 'true' || expired === 'true') {
        // Focus email input
        const emailInput = document.getElementById('email') as HTMLInputElement;
        if (emailInput) {
          emailInput.focus();
        }
      }
    }
  }, [searchParams, location.pathname]);

  // Listen for auth success from other tabs (email verification)
  useEffect(() => {
    const cleanup = listenForAuthSuccess((userId) => {
      console.log('Auth success received from another tab:', userId);
      const redirectPath = searchParams.get("redirect") || "/profile";
      
      // Show success toast
      toast.success("Email confirmed!", {
        description: "Welcome to heartlines. Redirecting to your profile...",
      });
      
      // Redirect this tab
      setTimeout(() => {
        navigate(redirectPath, { replace: true });
      }, 1000);
    });

    return cleanup;
  }, [navigate, searchParams]);

  // Redirect if already authenticated
  if (user && !loading) {
    const mode = searchParams.get('mode');
    const redirectTarget = mode === 'signin' ? '/coach' : '/profile';
    return <Navigate to={redirectTarget} replace />;
  }

  // Show loading state
  if (loading) {
    return <div className="min-h-screen questionnaire-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
      </div>;
  }
  const passwordSignIn = !isSignUp && usePassword;
  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (formErrors.length > 0) {
      setFormErrors([]);
    }
  };
  const validateForm = () => {
    const errors: string[] = [];
    if (!formData.email || !formData.email.includes('@')) {
      errors.push('Please enter a valid email address');
    }
    if (passwordSignIn && (!formData.password || formData.password.length < 6)) {
      errors.push('Password must be at least 6 characters long');
    }
    return errors;
  };
  const getErrorMessage = (error: any) => {
    const message = error.message || 'An error occurred';
    
    // Handle waitlist/capacity errors
    if (message.includes('WAITLIST_ACTIVE:') || message.includes('SIGNUP_CAP_REACHED:')) {
      // Extract the custom message after the prefix
      const customMessage = message.replace(/^(WAITLIST_ACTIVE:|SIGNUP_CAP_REACHED:)\s*/, '');
      setWaitlistMessage(customMessage);
      setShowWaitlist(true);
      return null; // Don't show error, show waitlist form instead
    }
    
    // Handle rate limiting
    if (message.includes('For security purposes, you can only request this after')) {
      const match = message.match(/after (\d+) seconds?/);
      const seconds = match ? match[1] : '10';
      return `Please wait ${seconds} seconds before requesting another email.`;
    }
    if (message.includes('over_email_send_rate_limit') || error.status === 429) {
      return 'You just requested an email—please wait about 10 seconds and try again.';
    }
    
    // Existing error messages
    if (message.includes('User already registered')) {
      return 'This email is already registered. Try signing in instead, or use a different email.';
    }
    if (message.includes('Invalid login credentials')) {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (message.includes('Email not confirmed')) {
      return 'Please check your email and click the verification link before signing in.';
    }
    return message;
  };
  const handleGoogleAuth = async () => {
    setIsSubmitting(true);
    try {
      if (isSignUp) {
        const status = await checkWaitlistStatus();
        if (status.waitlistActive) {
          setWaitlistMessage(status.waitlistMessage || undefined);
          setShowWaitlist(true);
          return;
        }
      }
      const { error } = await signInWithGoogle();
      if (error) setFormErrors([error.message]);
    } catch {
      setFormErrors(["couldn't continue with google. try email instead."]);
    } finally {
      setIsSubmitting(false);
    }
  };
  /** Where a returning member lands after signing in. */
  const returningDestination = (currentUser: { id: string; created_at: string } | null | undefined) => {
    // Check for return path in localStorage or location state
    const intendedReturn = localStorage.getItem('intended_plan_return');
    const locationState = location.state as { returnTo?: string } | null;

    // Determine if this is the user's first login
    let defaultDestination = '/coach'; // Default for returning users

    if (currentUser) {
      const userCreatedAt = new Date(currentUser.created_at);
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const isBrandNew = userCreatedAt > twentyFourHoursAgo;

      const firstLoginKey = `first_login_completed_${currentUser.id}`;
      const hasCompletedFirstLogin = localStorage.getItem(firstLoginKey);

      // If brand new user and hasn't completed first login, send to profile
      if (isBrandNew && !hasCompletedFirstLogin) {
        localStorage.setItem(firstLoginKey, 'true');
        defaultDestination = '/profile';
      }
    }

    return locationState?.returnTo || intendedReturn || defaultDestination;
  };

  /** Sends the code. Returns a message when it could not be sent. The waitlist takes over whenever it is on. */
  const requestCode = async (): Promise<string | null> => {
    const waitlistStatus = await checkWaitlistStatus();
    if (isSignUp && waitlistStatus.waitlistActive) {
      setWaitlistMessage(waitlistStatus.waitlistMessage || undefined);
      setShowWaitlist(true);
      return WAITLISTED;
    }
    // Sign-in opens new accounts too, unless the waitlist is on.
    const { error } = await sendEmailCode(formData.email.trim(), isSignUp || !waitlistStatus.waitlistActive);
    if (!error) return null;
    if (/WAITLIST_ACTIVE:|SIGNUP_CAP_REACHED:/.test(error.message || '')) { getErrorMessage(error); return WAITLISTED; }
    return emailCodeError(error);
  };

  const handleCode = async (code: string): Promise<string | null> => {
    const { error, user: member } = await verifyEmailCode(formData.email.trim(), code);
    if (error || !member) return emailCodeError(error ?? { message: 'invalid' });
    recordCodeSignIn(member);
    logEvent(isBrandNewMember(member) ? 'auth_signup_completed' : 'auth_signin_completed');
    // Someone who built their profile before signing up goes straight to Kai.
    navigate(isBrandNewMember(member) ? (hasCompleteGuestProfile() ? '/coach' : '/profile') : returningDestination(member), { replace: true });
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errors = validateForm();
    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }
    setIsSubmitting(true);
    setFormErrors([]);
    try {
      if (passwordSignIn) {
        logEvent('auth_signin_started');
        const {
          error
        } = await signIn(formData.email, formData.password);
        if (error) throw error;
        logEvent('auth_signin_completed');
        
        // Get the current session to access user data
        const { data: { session } } = await supabase.auth.getSession();
        navigate(returningDestination(session?.user));
      } else {
        logEvent(isSignUp ? 'auth_signup_started' : 'auth_signin_started');
        const message = await requestCode();
        if (message === WAITLISTED) return;
        if (message) setFormErrors([message]);
        else setCodeSent(true);
      }
    } catch (error: any) {
      const errorMsg = getErrorMessage(error);
      if (errorMsg) {
        setFormErrors([errorMsg]);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper functions for validation checks
  const isEmailValid = () => {
    return formData.email && formData.email.includes('@') && formData.email.length > 0;
  };
  const isPasswordValid = () => formData.password && formData.password.length >= 6;
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email) {
      setFormErrors(['Please enter your email address']);
      return;
    }
    setIsSubmitting(true);
    setFormErrors([]);
    try {
      const {
        error
      } = await resetPassword(formData.email);
      if (error) throw error;
      
      // Show success toast
      toast.success('Password reset email sent! 📧', {
        description: `Check ${formData.email} for your reset link.`
      });
      setResetEmailSent(true);
    } catch (error: any) {
      setFormErrors([getErrorMessage(error)]);
    } finally {
      setIsSubmitting(false);
    }
  };
  return <div className="min-h-screen bg-burgundy-800 auth-page-scroll relative">
      <div className="relative z-10 h-screen max-h-screen flex flex-col items-center justify-center px-4 overflow-y-auto">
        {/* Top section with logo and progress - only during sign-up */}
        {isSignUp && (
          <div className="w-full flex flex-col items-center space-y-1.5 sm:space-y-2 mb-3 sm:mb-4 flex-shrink-0">
            {/* Logo */}
            <div className="text-center">
              <img 
                src={BRAND.signUpLogoSrc}
                alt="heartlines logo"
                className="w-44 sm:w-48 md:w-56 lg:w-60 mx-auto max-w-full h-auto"
                loading="eager"
                {...({ fetchpriority: "high" } as any)}
              />
            </div>
            
            {/* Progress Bar */}
            <div className="w-full max-w-xs sm:max-w-sm px-1">
              <div className="p-1.5 sm:p-2 rounded-xl glass-burgundy shadow-lg">
                <div className="grid grid-cols-3 gap-1 sm:gap-1.5 items-center mb-2">
                  {/* Step 1 - active */}
                  <div className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center flex-shrink-0" style={{
                  background: 'var(--gradient-primary-button)'
                }}>1</div>
                    <span className="text-white text-[12px] sm:text-[13px] leading-tight font-medium whitespace-nowrap">join free</span>
                  </div>
                  {/* Step 2 */}
                  <div className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/15 text-white/60 text-[11px] sm:text-xs font-semibold flex items-center justify-center flex-shrink-0">2</div>
                    <span className="text-white/70 text-[12px] sm:text-[13px] leading-tight whitespace-nowrap">build profiles</span>
                  </div>
                  {/* Step 3 */}
                  <div className="flex items-center justify-center gap-1 sm:gap-1.5">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/15 text-white/60 text-[11px] sm:text-xs font-semibold flex items-center justify-center flex-shrink-0">3</div>
                    <span className="text-white/70 text-[12px] sm:text-[13px] leading-tight whitespace-nowrap">chat w/ kai</span>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-white/10 rounded-full h-1">
                  <div className="h-1 rounded-full w-1/3" style={{
                background: 'var(--gradient-primary-button)'
              }}></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form container - centered and flexible */}
        <div className="w-full flex flex-col items-center flex-shrink-0">
          <div className="w-full max-w-xs sm:max-w-sm md:max-w-md mx-auto">
            <div className={`questionnaire-card signup-choice-card p-5 sm:p-6 md:p-7 lg:p-8 ${codeSent ? 'signup-modal-card' : ''}`}>
          {showWaitlist ? (
            <WaitlistForm 
              email={formData.email}
              message={waitlistMessage}
              onBack={() => {
                setShowWaitlist(false);
                setWaitlistMessage(undefined);
                navigate('/');
              }}
            />
          ) : codeSent ? <div className="text-center space-y-3">
              <div className="py-1">
                <div className="auth-brand-emblem"><Mail className="h-6 w-6" aria-hidden="true" /></div>
                <h1 className="font-playfair text-3xl font-normal text-foreground mb-2">check your email</h1>
                <p className="text-foreground/80 text-sm break-words">
                  enter the {EMAIL_CODE_LENGTH}-digit code we sent to {formData.email.trim()}.
                </p>
              </div>
              <EmailCodeStep
                onSubmitCode={handleCode}
                onResend={async () => { const message = await requestCode(); return message === WAITLISTED ? null : message; }}
                onChangeEmail={() => setCodeSent(false)}
              />
            </div> : showForgotPassword ? <>
              <div className="text-center mb-4">
                <h1 className="text-2xl font-bold text-white mb-2">
                  {resetEmailSent ? 'check your email' : 'reset password'}
                </h1>
                {resetEmailSent && <p className="text-white/70 text-sm">
                    we've sent a password reset link to <strong>{formData.email}</strong>
                  </p>}
              </div>

              {resetEmailSent ? <div className="text-center space-y-4">
                  
                  <Button onClick={() => {
              setShowForgotPassword(false);
              setResetEmailSent(false);
              setFormErrors([]);
            }} variant="ghost" className="text-white/60 hover:text-white/80 hover:bg-white/5 text-sm">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    back to sign in
                  </Button>
                </div> : <form onSubmit={handleResetPassword} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="reset-email" className="text-white text-sm">
                      email
                    </Label>
                    <Input 
                      id="reset-email"
                      name="email"
                      type="email" 
                      autoComplete="email"
                      inputMode="email"
                      value={formData.email} 
                      onChange={e => handleInputChange('email', e.target.value)} 
                      placeholder="your email address" 
                      required 
                    />
                  </div>

                  {formErrors.length > 0 && <div className="p-3 rounded-lg bg-red-500/20 border border-red-400/30">
                      {formErrors.map((error, index) => <p key={index} className="text-red-300 text-xs">
                          {error}
                        </p>)}
                    </div>}

                  <Button type="submit" disabled={isSubmitting} className="w-full questionnaire-button-primary py-2 text-sm">
                    {isSubmitting ? 'sending...' : 'send reset link'}
                  </Button>

                  <Button onClick={() => {
              setShowForgotPassword(false);
              setFormErrors([]);
            }} variant="ghost" className="w-full text-white/60 hover:text-white/80 hover:bg-white/5 text-sm">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    back to sign in
                  </Button>
                </form>}
            </> : <>
          {!isSignUp && <div className="text-center mb-3 sm:mb-4 flex-shrink-0">
            <PhoneLockup 
              size="lg"
              showTagline={true}
              className="mx-auto w-48 sm:w-64 md:w-72 lg:w-80 max-w-full"
            />
          </div>}

          {isSignUp && <div className="text-center mb-6 pt-2">
            <h1 className="text-2xl sm:text-3xl font-semibold text-white mb-2">let's talk about it.</h1>
            <p className="text-white/70 text-sm">just your email. no password needed.</p>
          </div>}
          {GOOGLE_SIGN_IN_ENABLED && !passwordSignIn && <>
            <GoogleSignInButton onClick={handleGoogleAuth} disabled={isSubmitting} />
            <div className="my-5 flex items-center gap-3 text-white/60 text-sm" aria-hidden="true">
              <span className="h-px flex-1 bg-white/25" />or<span className="h-px flex-1 bg-white/25" />
            </div>
          </>}
          <form onSubmit={handleSubmit} method="post" className="space-y-1.5 sm:space-y-3" autoComplete="on">
            <div className="space-y-1">
              <Label htmlFor="email" className={passwordSignIn ? "text-white text-sm" : "sr-only"}>
                email
              </Label>
              <div className="relative">
                  <Input 
                    id="email"
                    name={isSignUp ? "email" : "username"}
                    type="email" 
                    autoComplete={isSignUp ? "email" : "username"}
                    inputMode="email"
                    value={formData.email} 
                    onChange={e => handleInputChange('email', e.target.value)} 
                    placeholder="your email address" 
                    className={`signup-choice-input ${isEmailValid() ? 'pr-12' : ''}`} 
                    required 
                  />
                {isEmailValid() && <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-green-400" />}
              </div>
            </div>

            {passwordSignIn && <div className="space-y-1">
              <Label htmlFor="password" className="text-white text-sm">
                password
              </Label>
              <div className="space-y-2">
                <div className="relative">
                  <Input 
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'} 
                    autoComplete="current-password"
                    value={formData.password} 
                    onChange={e => handleInputChange('password', e.target.value)} 
                    placeholder="keep it secret" 
                    className={`signup-choice-input ${isPasswordValid() ? 'pr-20' : 'pr-12'}`} 
                    required 
                  />
                  <Button type="button" variant="ghost" size="sm" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-8 top-0 h-full px-3 text-white/60 hover:text-white hover:bg-transparent">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  {isPasswordValid() && <CheckCircle className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-green-400" />}
                </div>
               </div>
               {<div className="text-left">
                  <button type="button" onClick={() => setShowForgotPassword(true)} className="text-xs text-coral-400 hover:text-coral-300 underline">
                    locked out?
                  </button>
                 </div>}
             </div>}

            {formErrors.length > 0 && <div className="p-3 rounded-lg bg-red-500/20 border border-red-400/30">
                {formErrors.map((error, index) => <p key={index} className="text-red-300 text-xs">
                    {error}
                  </p>)}
              </div>}

            <Button type="submit" disabled={isSubmitting} className="w-full signup-choice-submit">
              {isSubmitting ? 'processing...' : passwordSignIn ? (isVerifiedFlow ? 'continue to heartlines' : 'sign in') : isSignUp ? 'continue for free' : 'email me a code'}
            </Button>
          </form>

              {!passwordSignIn && <p className="mt-2.5 text-center text-[13px] text-white/75">we'll email you a sign-in code.</p>}
              {!isSignUp && <div className="text-center">
                <button type="button" onClick={() => { setUsePassword(!usePassword); setFormErrors([]); handleInputChange('password', ''); }} className="inline-flex min-h-11 items-center text-[13px] text-coral-400 hover:text-coral-300 underline">
                  {usePassword ? 'email me a code instead' : 'use a password instead'}
                </button>
              </div>}

              {/* Toggle between sign up and sign in */}
              <div className="mt-3 sm:mt-4 text-center">
                <p className="text-white/70 text-xs">
                  {isSignUp ? 'already have an account?' : 'need an account?'}
                  {' '}
                  <button type="button" onClick={() => {
                setIsSignUp(!isSignUp);
                setUsePassword(false);
                setFormErrors([]);
                setFormData({
                  email: '',
                  password: ''
                });
              }} className="text-coral-400 hover:text-coral-300 underline font-medium">
                    {isSignUp ? 'sign in' : 'sign up'}
                  </button>
                </p>
                
                {/* Back to Home button */}
                <Button variant="ghost" onClick={() => navigate('/')} className="text-white/60 hover:bg-transparent hover:text-white/60 active:text-white/80 text-xs py-1 h-auto -mt-1 sm:-mt-2 md:mt-1.5 mb-1 sm:mb-0 transition-none">
                  <ArrowLeft className="h-3 w-3 mr-1" />
                  back to home
                </Button>
              </div>
            </>}
            </div>
          </div>
        </div>
      </div>
    </div>;
};
export default Auth;