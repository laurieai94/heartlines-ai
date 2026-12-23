import { useState, useEffect } from 'react';
import { Mail, BarChart3, Key, Trash2, Download } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useOptimizedMobile } from '@/hooks/useOptimizedMobile';
import { useAnalyticsConsent } from '@/hooks/useAnalyticsConsent';
import { validatePasswordPolicy } from '@/utils/passwordPolicy';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { cleanupAuthState } from '@/utils/authCleanup';
import { useAuth } from '@/contexts/AuthContext';
import EmailCodeStep from '@/components/auth/EmailCodeStep';
import { EMAIL_CODE_LENGTH, cleanCode, emailCodeError } from '@/lib/emailCode';

const AccountSecurity = () => {
  const { isMobile } = useOptimizedMobile();
  const navigate = useNavigate();
  const analytics = useAnalyticsConsent();
  
  // Password change state
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  
  // Account deletion state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  
  // Data export state
  const [exporting, setExporting] = useState(false);
  
  // User email state
  const [userEmail, setUserEmail] = useState<string | null>(null);
  // Members who joined with an emailed code have no password until they set one here.
  const [hasPassword, setHasPassword] = useState(true);
  const [setPasswordStep, setSetPasswordStep] = useState<'start' | 'code' | 'password'>('start');
  const [sendingCode, setSendingCode] = useState(false);
  const [deleteCode, setDeleteCode] = useState('');
  const [deleteCodeSent, setDeleteCodeSent] = useState(false);
  const { sendEmailCode, verifyEmailCode } = useAuth();
  
  useEffect(() => {
    const getUserEmail = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) {
        setUserEmail(user.email);
      }
      setHasPassword(user?.user_metadata?.passwordless !== true);
    };
    getUserEmail();
  }, []);

  /** Emails this member a fresh code. Returns a message when it could not be sent. */
  const requestOwnCode = async (): Promise<string | null> => {
    if (!userEmail) return 'something went wrong. please try again.';
    const { error } = await sendEmailCode(userEmail, false);
    return error ? emailCodeError(error) : null;
  };

  const startCodeFor = async (purpose: 'password' | 'delete') => {
    setSendingCode(true);
    try {
      const message = await requestOwnCode();
      if (message) {
        toast({ title: "code not sent", description: message, variant: "destructive" });
      } else if (purpose === 'password') {
        setSetPasswordStep('code');
      } else {
        setDeleteCodeSent(true);
      }
    } finally {
      setSendingCode(false);
    }
  };

  const confirmOwnCode = async (code: string): Promise<string | null> => {
    const { error, user } = await verifyEmailCode(userEmail || '', code);
    if (error || !user) return emailCodeError(error ?? { message: 'invalid' });
    setSetPasswordStep('password');
    return null;
  };

  const handleSetPassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: "passwords don't match", description: "new password and confirmation must match", variant: "destructive" });
      return;
    }
    const validation = validatePasswordPolicy(newPassword);
    if (!validation.isValid) {
      toast({ title: "invalid password", description: validation.message, variant: "destructive" });
      return;
    }
    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword, data: { passwordless: false } });
      if (error) throw error;
      setHasPassword(true);
      setShowPasswordDialog(false);
      setSetPasswordStep('start');
      setNewPassword('');
      setConfirmPassword('');
      toast({ title: "password set", description: "you can now sign in with your password or an emailed code" });
    } catch (error: any) {
      toast({ title: "password not set", description: error.message, variant: "destructive" });
    } finally {
      setChangingPassword(false);
    }
  };
  
  const handleAnalyticsChange = (checked: boolean) => analytics.set(checked);
  
  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Missing fields",
        description: "Please fill in all password fields",
        variant: "destructive"
      });
      return;
    }
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "New password and confirmation must match",
        variant: "destructive"
      });
      return;
    }
    
    const validation = validatePasswordPolicy(newPassword);
    if (!validation.isValid) {
      toast({
        title: "Invalid password",
        description: validation.message,
        variant: "destructive"
      });
      return;
    }
    
    setChangingPassword(true);
    
    try {
      // Verify current password by trying to sign in
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        throw new Error('No user found');
      }
      
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      });
      
      if (signInError) {
        toast({
          title: "Invalid current password",
          description: "Please check your current password and try again",
          variant: "destructive"
        });
        return;
      }
      
      // Update password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (updateError) throw updateError;
      
      toast({
        title: "Password changed",
        description: "Your password has been updated successfully"
      });
      
      setShowPasswordDialog(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast({
        title: "Error changing password",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setChangingPassword(false);
    }
  };
  
  const handleDataExport = async () => {
    setExporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user found');

      // Fetch all user data in parallel
      const [
        profileResult,
        personalProfileResult,
        partnerProfileResult,
        conversationsResult,
        remindersResult,
        onboardingResult
      ] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('user_profiles').select('*').eq('user_id', user.id).eq('profile_type', 'your').maybeSingle(),
        supabase.from('user_profiles').select('*').eq('user_id', user.id).eq('profile_type', 'partner').maybeSingle(),
        supabase.from('chat_conversations').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('user_reminders').select('*').eq('user_id', user.id),
        supabase.from('onboarding_status').select('*').eq('user_id', user.id).maybeSingle()
      ]);

      const exportData = {
        exportedAt: new Date().toISOString(),
        user: {
          email: user.email
        },
        profile: profileResult.data ? {
          name: profileResult.data.name,
          avatar_url: profileResult.data.avatar_url,
          phone_number: profileResult.data.phone_number,
          created_at: profileResult.data.created_at
        } : null,
        personalProfile: personalProfileResult.data ? {
          demographics: personalProfileResult.data.demographics_data,
          questionnaire: personalProfileResult.data.profile_data
        } : null,
        partnerProfile: partnerProfileResult.data ? {
          demographics: partnerProfileResult.data.demographics_data,
          questionnaire: partnerProfileResult.data.profile_data
        } : null,
        conversations: conversationsResult.data?.map(conv => ({
          id: conv.id,
          title: conv.title,
          messages: conv.messages,
          created_at: conv.created_at,
          updated_at: conv.updated_at
        })) || [],
        reminders: remindersResult.data || [],
        onboardingStatus: onboardingResult.data || null
      };

      // Create and download JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `heartlines-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "data exported",
        description: "your data has been downloaded as a json file"
      });
    } catch (error: any) {
      toast({
        title: "export failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };
  
  const handleAccountDeletion = async () => {
    if (deleteConfirmation !== 'DELETE') {
      toast({
        title: "Confirmation required",
        description: "Please type DELETE to confirm account deletion",
        variant: "destructive"
      });
      return;
    }
    
    if (hasPassword ? !deletePassword : deleteCode.length !== EMAIL_CODE_LENGTH) {
      toast({
        title: hasPassword ? "Password required" : "Code required",
        description: hasPassword ? "Please enter your password to confirm deletion" : "Please enter the code we emailed you to confirm deletion",
        variant: "destructive"
      });
      return;
    }
    
    setDeletingAccount(true);
    
    try {
      // The server checks the password or emailed code again, cancels any plan and removes everything.
      const { data, error } = await supabase.functions.invoke('delete-account', {
        body: hasPassword ? { confirmation: 'DELETE', password: deletePassword } : { confirmation: 'DELETE', code: deleteCode }
      });

      if (error || !data?.deleted) {
        const status = (error as any)?.context?.status;
        toast({
          title: status === 403 ? (hasPassword ? "Invalid password" : "Invalid code") : "Account not deleted",
          description: status === 403
            ? (hasPassword ? "Please check your password and try again" : "That code didn't work or has expired. Ask for a new one and try again")
            : "We couldn't finish deleting your account. Please try again or contact support@heartlines.ai.",
          variant: "destructive"
        });
        return;
      }

      // The account no longer exists: clear this device and end the session locally.
      cleanupAuthState();
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});

      toast({
        title: "Account deleted",
        description: "Your account, conversations and profiles have been permanently deleted. Any subscription was cancelled."
      });

      navigate('/');
    } catch (error: any) {
      toast({
        title: "Error deleting account",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setDeletingAccount(false);
    }
  };
  
  return <>
      <div className={`${isMobile ? 'account-mobile' : ''} ${isMobile ? 'space-y-2' : 'space-y-1.5'}`}>
        {/* Account Email */}
        <div className={`flex items-center gap-3 ${isMobile ? 'p-3' : 'p-2'} bg-white/5 rounded-lg border border-white/10`}>
          <div className="rounded-lg bg-primary/10 p-2">
            <Mail className="text-pink-400 w-5 h-5" />
          </div>
          <div>
            <p className="text-white/60 text-xs">signed in as</p>
            <p className="text-white text-sm font-medium">
              {userEmail || 'loading...'}
            </p>
          </div>
        </div>

        {/* Data Export */}
        <Card className={`${isMobile ? 'rounded-lg' : ''} bg-white/10 backdrop-blur-sm border border-white/20`}>
          <CardHeader className={isMobile ? 'p-2.5 pb-1.5' : 'p-2'}>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg bg-primary/10 ${isMobile ? 'p-2' : 'p-2'}`}>
                <Download className={`text-pink-400 ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} />
              </div>
              <div>
                <CardTitle className={`${isMobile ? 'text-base font-medium' : 'text-base font-medium'} text-white`}>export your data</CardTitle>
                <CardDescription className={`${isMobile ? 'text-sm leading-snug' : 'text-sm'} text-white/60`}>
                  download all your personal data in json format
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className={isMobile ? 'p-2.5 pt-0' : 'p-2 pt-0'}>
            <Button 
              onClick={handleDataExport}
              disabled={exporting}
              variant="outline"
              className={`w-full bg-white/5 border-white/20 text-white hover:bg-white/10 hover:text-white touch-manipulation ${isMobile ? 'text-sm h-11' : 'text-sm h-8'}`}
            >
              {exporting ? 'exporting...' : 'export my data'}
            </Button>
          </CardContent>
        </Card>

        {/* Analytics */}
        <Card className={`${isMobile ? 'rounded-lg' : ''} bg-white/10 backdrop-blur-sm border border-white/20`}>
          <CardHeader className={isMobile ? 'p-2.5 pb-1.5' : 'p-2'}>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg bg-primary/10 ${isMobile ? 'p-2' : 'p-2'}`}>
                <BarChart3 className={`text-pink-400 ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} />
              </div>
              <div>
                <CardTitle className={`${isMobile ? 'text-base font-medium' : 'text-base font-medium'} text-white`}>analytics</CardTitle>
                <CardDescription className={`${isMobile ? 'text-sm leading-snug' : 'text-sm'} text-white/60`}>
                  help us improve your experience
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className={isMobile ? 'p-2.5 pt-0' : 'p-2 pt-0'}>
            <div className={`flex items-start justify-between touch-manipulation ${isMobile ? 'gap-3' : 'gap-4'}`}>
              <div className="flex-1 space-y-1">
                <p className={`font-medium ${isMobile ? 'text-sm' : 'text-sm'} text-white`}>
                  analytics cookies
                </p>
                <p className={`text-white/60 ${isMobile ? 'text-sm leading-snug' : 'text-sm'}`}>
                  we always count visits without identifying you. when on, analytics cookies also measure clicks and other actions
                </p>
              </div>
              <Switch checked={analytics.enabled} disabled={analytics.locked} aria-label="analytics cookies" onCheckedChange={handleAnalyticsChange} className="touch-manipulation flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card className={`${isMobile ? 'rounded-lg' : ''} bg-white/10 backdrop-blur-sm border border-white/20`}>
          <CardHeader className={isMobile ? 'p-2.5 pb-1.5' : 'p-2'}>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg bg-primary/10 ${isMobile ? 'p-2' : 'p-2'}`}>
                <Key className={`text-pink-400 ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} />
              </div>
              <div>
                <CardTitle className={`${isMobile ? 'text-base font-medium' : 'text-base font-medium'} text-white`}>password</CardTitle>
                <CardDescription className={`${isMobile ? 'text-sm leading-snug' : 'text-sm'} text-white/60`}>
                  {hasPassword ? 'change your account password' : 'add a password so you can sign in without an emailed code'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className={isMobile ? 'p-2.5 pt-0' : 'p-2 pt-0'}>
            <Button 
              onClick={() => setShowPasswordDialog(true)}
              variant="outline"
              className={`w-full bg-white/5 border-white/20 text-white hover:bg-white/10 hover:text-white touch-manipulation ${isMobile ? 'text-sm h-11' : 'text-sm h-8'}`}
            >
              {hasPassword ? 'change password' : 'set a password'}
            </Button>
          </CardContent>
        </Card>

        {/* Danger Zone - Account Deletion */}
        <Card className={`${isMobile ? 'rounded-lg' : ''} bg-red-500/10 backdrop-blur-sm border border-red-500/30`}>
          <CardHeader className={isMobile ? 'p-2.5 pb-1.5' : 'p-2'}>
            <div className="flex items-center gap-2">
              <div className={`rounded-lg bg-red-500/10 ${isMobile ? 'p-2' : 'p-2'}`}>
                <Trash2 className={`text-red-400 ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} />
              </div>
              <div>
                <CardTitle className={`${isMobile ? 'text-base font-medium' : 'text-base font-medium'} text-white`}>danger zone</CardTitle>
                <CardDescription className={`${isMobile ? 'text-sm leading-snug' : 'text-sm'} text-red-200/60`}>
                  permanently delete your account and all data
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className={isMobile ? 'p-2.5 pt-0' : 'p-2 pt-0'}>
            <Button 
              onClick={() => setShowDeleteDialog(true)}
              variant="destructive"
              className={`w-full bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 hover:text-red-400 touch-manipulation ${isMobile ? 'text-sm h-11' : 'text-sm h-8'}`}
            >
              delete account
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Password Change Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="bg-gradient-to-br from-background/95 to-background/98 border-white/20">
          {hasPassword ? <>
          <DialogHeader>
            <DialogTitle className="text-white">Change Password</DialogTitle>
            <DialogDescription className="text-white/60">
              Enter your current password and choose a new one. Password must be at least 8 characters with uppercase, lowercase, number, and special character.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="current-password" className="text-white">Current Password</Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                placeholder="Enter current password"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-white">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                placeholder="Enter new password"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-white">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-white/5 border-white/20 text-white"
                placeholder="Confirm new password"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowPasswordDialog(false)}
              className="bg-white/5 border-white/20 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button 
              onClick={handlePasswordChange}
              disabled={changingPassword}
              className="bg-pink-500 hover:bg-pink-600 text-white"
            >
              {changingPassword ? 'Changing...' : 'Change Password'}
            </Button>
          </DialogFooter>
          </> : <>
          <DialogHeader>
            <DialogTitle className="text-white">set a password</DialogTitle>
            <DialogDescription className="text-white/60">
              {setPasswordStep === 'start' && `we'll email a code to ${userEmail || 'your email'} to confirm it's you, then you can choose a password.`}
              {setPasswordStep === 'code' && `enter the ${EMAIL_CODE_LENGTH}-digit code we sent to ${userEmail}.`}
              {setPasswordStep === 'password' && 'at least 8 characters with uppercase, lowercase, a number and a special character.'}
            </DialogDescription>
          </DialogHeader>
          {setPasswordStep === 'start' && (
            <Button onClick={() => startCodeFor('password')} disabled={sendingCode || !userEmail} className="bg-pink-500 hover:bg-pink-600 text-white min-h-11">
              {sendingCode ? 'sending...' : 'email me a code'}
            </Button>
          )}
          {setPasswordStep === 'code' && (
            <div className="signup-choice-card">
              <EmailCodeStep inputId="set-password-code" onSubmitCode={confirmOwnCode} onResend={requestOwnCode} />
            </div>
          )}
          {setPasswordStep === 'password' && <>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="set-new-password" className="text-white">new password</Label>
                <Input id="set-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="bg-white/5 border-white/20 text-white" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="set-confirm-password" className="text-white">confirm new password</Label>
                <Input id="set-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="bg-white/5 border-white/20 text-white" />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleSetPassword} disabled={changingPassword} className="bg-pink-500 hover:bg-pink-600 text-white min-h-11">
                {changingPassword ? 'saving...' : 'save password'}
              </Button>
            </DialogFooter>
          </>}
          </>}
        </DialogContent>
      </Dialog>

      {/* Account Deletion Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-gradient-to-br from-background/95 to-background/98 border-red-500/30">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Delete Account Permanently?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60 space-y-3">
              <p>This action cannot be undone. This will permanently delete your account and remove all your data from our servers, including:</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>Your profile and personal information</li>
                <li>All conversations and chat history</li>
                <li>Reminders and preferences</li>
                <li>Your subscription, which is cancelled immediately without a refund for the current period</li>
              </ul>
              <p>Stripe keeps payment records required for tax and legal purposes. This does not issue a refund.</p>
              <div className="pt-4 space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="delete-confirmation" className="text-white">Type <span className="font-bold text-red-400">DELETE</span> to confirm</Label>
                  <Input
                    id="delete-confirmation"
                    value={deleteConfirmation}
                    onChange={(e) => setDeleteConfirmation(e.target.value)}
                    className="bg-white/5 border-red-500/30 text-white"
                    placeholder="Type DELETE"
                  />
                </div>
                {hasPassword ? <div className="space-y-2">
                  <Label htmlFor="delete-password" className="text-white">Enter your password to confirm</Label>
                  <Input
                    id="delete-password"
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    className="bg-white/5 border-red-500/30 text-white"
                    placeholder="Your password"
                  />
                </div> : <div className="space-y-2">
                  <Label htmlFor="delete-code" className="text-white">Enter the code we email you to confirm</Label>
                  <Input
                    id="delete-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={deleteCode}
                    onChange={(e) => setDeleteCode(cleanCode(e.target.value))}
                    className="bg-white/5 border-red-500/30 text-white"
                    placeholder={`${EMAIL_CODE_LENGTH}-digit code`}
                  />
                  <Button type="button" variant="outline" onClick={() => startCodeFor('delete')} disabled={sendingCode || !userEmail} className="w-full min-h-11 bg-white/5 border-white/20 text-white hover:bg-white/10 hover:text-white">
                    {sendingCode ? 'sending...' : deleteCodeSent ? 'email me a new code' : 'email me a code'}
                  </Button>
                </div>}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/20 text-white hover:bg-white/10">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAccountDeletion}
              disabled={deletingAccount || deleteConfirmation !== 'DELETE'}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {deletingAccount ? 'Deleting...' : 'Delete Account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>;
};
export default AccountSecurity;