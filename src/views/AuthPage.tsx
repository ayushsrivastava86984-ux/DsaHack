import React, { useEffect, useState } from 'react';
import { Problem, ScreenId, UserProfile } from '../types';
import { supabase } from '../lib/supabase';
import {
  buildDemoUserProfile,
  buildUserProfileFromSupabase,
  clearDemoSession,
  createDemoSession,
  DemoSessionPayload,
  ensureStudentProfile,
  readDemoSession,
} from '../utils/userData';
import { getAllUserSubmissions } from '../services/submissionsService';
import {
  ArrowRight,
  Lock,
  Mail,
  User,
  KeyRound,
  CheckCircle2,
  Sparkles,
  ShieldAlert,
  ArrowLeft,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface AuthPageProps {
  initialMode?: 'login' | 'signup' | 'forgot_password' | 'reset_password';
  onNavigate: (screen: ScreenId) => void;
  onLoginSuccess: (user: UserProfile) => void;
  redirectNotice?: string | null;
  problems?: Problem[];
}

const RESEND_COOLDOWN_SECONDS = 60;

export const AuthPage: React.FC<AuthPageProps> = ({
  initialMode = 'login',
  onNavigate,
  onLoginSuccess,
  redirectNotice,
  problems = [],
}) => {
  const [mode, setMode] = useState<
    'login' | 'signup' | 'forgot_password' | 'reset_password' | 'verify_email' | 'demo_signup'
  >(initialMode);

  // Synchronize mode whenever initialMode prop changes
  useEffect(() => {
    setMode(initialMode);
    setErrorMessage(null);
    setStatusMessage(null);
    const { session, expired } = readDemoSession();
    setExistingDemoSession(session);
    if (expired) {
      setErrorMessage(
        'Your temporary demo session has expired. Click "Continue as Demo User" or create a new demo account.'
      );
    }
  }, [initialMode]);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [existingDemoSession, setExistingDemoSession] = useState<DemoSessionPayload | null>(() => {
    const { session } = readDemoSession();
    return session;
  });

  // Countdown timer for Resend OTP button
  useEffect(() => {
    if (mode !== 'verify_email' || resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [mode, resendCooldown]);

  const switchMode = (
    nextMode: 'login' | 'signup' | 'forgot_password' | 'verify_email' | 'demo_signup'
  ) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const { session, expired } = readDemoSession();
    setExistingDemoSession(session);
    if (expired) {
      setErrorMessage(
        'Your temporary demo session has expired. Start a new demo session or sign in with your account.'
      );
    }
    setMode(nextMode);
  };

  const launchDemoProfile = (demo: DemoSessionPayload, message: string) => {
    setExistingDemoSession(demo);
    const demoProfile = buildDemoUserProfile(
      demo,
      problems,
      getAllUserSubmissions(demo.id)
    );
    setPassword('');
    setConfirmPassword('');
    setStatusMessage(message);
    onLoginSuccess(demoProfile);
  };

  const handleContinueAsDemoUser = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { session: currentDemo } = readDemoSession();
      const demo = currentDemo || createDemoSession();
      launchDemoProfile(
        demo,
        currentDemo
          ? `Resumed Demo Mode as ${demo.name}. Entering dashboard...`
          : 'Demo Mode activated! Entering DsaHack dashboard...'
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to start demo session right now.'
      );
    }
  };

  const handleClearExistingDemo = () => {
    clearDemoSession();
    setExistingDemoSession(null);
    setErrorMessage(null);
    setStatusMessage('Temporary demo session cleared.');
  };

  const handleDemoSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setErrorMessage('All demo account fields are required.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    try {
      const { session: currentDemo, expired } = readDemoSession();
      if (expired) {
        setExistingDemoSession(null);
      }
      if (currentDemo && currentDemo.email.toLowerCase() === trimmedEmail.toLowerCase()) {
        setExistingDemoSession(currentDemo);
        setErrorMessage(
          `A demo session for ${trimmedEmail} is already active. Resume it below or clear your current demo session first.`
        );
        return;
      }

      const createdDemo = createDemoSession({
        fullName: trimmedName,
        email: trimmedEmail,
      });

      launchDemoProfile(
        createdDemo,
        `Demo account created for ${createdDemo.name}! Entering Demo Mode (no OTP or Supabase account created)...`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unexpected error creating demo session.'
      );
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please fill in both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setErrorMessage('Please verify your email with the 6-digit OTP sent to your inbox first.');
        } else {
          setErrorMessage(error.message);
        }
        return;
      }

      if (!data.user) {
        setErrorMessage('Sign in did not return an active user account.');
        return;
      }

      const profileMeta = await ensureStudentProfile(data.user);
      const profile = buildUserProfileFromSupabase(
        data.user,
        problems,
        getAllUserSubmissions(data.user.id),
        profileMeta
      );
      setStatusMessage('Authentication verified! Loading dashboard...');
      onLoginSuccess(profile);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPassword) {
      setErrorMessage('All signup fields are required.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match. Please verify.');
      return;
    }

    const derivedUsername =
      trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '') ||
      trimmedEmail.split('@')[0].toLowerCase().replace(/[^a-z0-9_]+/g, '');

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            username: derivedUsername,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      // Supabase returns empty identities when email is already registered & confirmation is enabled
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMessage('An account with this email already exists. Please sign in or reset your password.');
        return;
      }

      if (!data.user) {
        setErrorMessage('Signup could not be completed. Please try again.');
        return;
      }

      // Clear password inputs and move strictly to the 6-digit Email OTP verification step
      setPassword('');
      setConfirmPassword('');
      setVerificationCode('');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setMode('verify_email');
      setStatusMessage(
        `We sent a 6-digit verification OTP to ${trimmedEmail}. Enter it below to activate your account.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not create student account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    const token = verificationCode.replace(/\D/g, '').trim();

    if (!trimmedEmail) {
      setErrorMessage('Missing registered email address. Please sign up again.');
      return;
    }

    if (token.length !== 6) {
      setErrorMessage('Please enter the complete 6-digit OTP code from your email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: trimmedEmail,
        token,
        type: 'signup',
      });

      if (error) {
        setErrorMessage(
          error.message || 'Invalid or expired OTP. Please check your inbox or request a new OTP.'
        );
        return;
      }

      const { data: userRes } = await supabase.auth.getUser();
      const verifiedUser = userRes.user || data.user;

      if (!verifiedUser || !data.session) {
        setErrorMessage('OTP could not establish an authenticated session. Please try again.');
        return;
      }

      const profileMeta = await ensureStudentProfile(verifiedUser);
      const profile = buildUserProfileFromSupabase(
        verifiedUser,
        problems,
        getAllUserSubmissions(verifiedUser.id),
        profileMeta
      );

      setVerificationCode('');
      setStatusMessage('Email verified! Loading your student dashboard...');
      onLoginSuccess(profile);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || isResending || resendCooldown > 0) return;

    setIsResending(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: trimmedEmail,
      });
      if (error) {
        setErrorMessage(error.message);
        if (error.message.toLowerCase().includes('security purposes') || error.status === 429) {
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
        }
      } else {
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        setStatusMessage(`A new 6-digit OTP has been sent to ${trimmedEmail}.`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to resend OTP email.');
    } finally {
      setIsResending(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Please enter your account email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setStatusMessage(
        `Password reset email sent to ${trimmedEmail}. Open the recovery link in your inbox to set a new password.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (password.length < 6) {
      setErrorMessage('New password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setPassword('');
      setConfirmPassword('');
      if (data.user) {
        const profileMeta = await ensureStudentProfile(data.user);
        const profile = buildUserProfileFromSupabase(
          data.user,
          problems,
          getAllUserSubmissions(data.user.id),
          profileMeta
        );
        setStatusMessage('Password updated successfully!');
        onLoginSuccess(profile);
      } else {
        setStatusMessage('Password updated! You can now sign in.');
        switchMode('login');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-stretch">
      <div className="w-full max-w-7xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 lg:min-h-[640px] border-y-2 lg:border-2 border-[#171717] dark:border-[#383838] lg:rounded-3xl overflow-hidden bg-white dark:bg-[#212121] neo-shadow-lg lg:my-10">
        
        {/* LEFT SIDE: DsaHack Branding & Illustration */}
        <div className="lg:col-span-5 min-w-0 bg-[#FFF4E6] dark:bg-[#1a1a1a] p-4 sm:p-8 lg:p-12 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-[#171717] dark:border-[#383838] relative overflow-hidden">
          
          <div className="space-y-4 relative z-10">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="inline-flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </button>

            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl neo-border overflow-hidden bg-black flex items-center justify-center shadow-[2px_2px_0px_0px_#171717] dark:shadow-[2px_2px_0px_0px_#383838]">
                <img
                  src="/logo.png"
                  alt="DsaHack Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-2xl font-extrabold text-[#171717] dark:text-white">
                Dsa<span className="text-[#F4A6C1]">Hack</span>
              </span>
            </div>

            <div className="inline-block px-2.5 py-1 rounded-md bg-[#FFF0B3] text-[#171717] neo-border-sm text-[11px] font-bold">
              Code. Compete. Conquer.
            </div>

            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed max-w-sm">
              Master Data Structures & Algorithms, practice real interview questions, and conquer the coding leaderboard.
            </p>
          </div>

          {/* 3D Illustration - hidden on mobile so user immediately sees login form */}
          <div className="hidden sm:block my-6 relative rounded-2xl neo-border overflow-hidden bg-white dark:bg-[#242424] aspect-4/3 shadow-[3px_3px_0px_0px_#171717] dark:shadow-[3px_3px_0px_0px_#383838]">
            <img 
              src="/images/dsa_auth_illustration_1793517789177.jpg" 
              alt="DsaHack Coder Workspace"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Motivational Bottom Quote */}
          <div className="hidden sm:block p-3.5 rounded-xl bg-[#D8EEDC] neo-border-sm text-[#171717] text-xs font-semibold relative z-10">
            <p className="italic">
              "Consistency outperforms natural talent. Solve one problem today, build intuition forever."
            </p>
          </div>

        </div>

        {/* RIGHT SIDE: Authentication Form */}
        <div className="lg:col-span-7 min-w-0 p-4 sm:p-8 lg:p-12 flex flex-col justify-center bg-white dark:bg-[#212121]">
          
          <div className="max-w-md w-full mx-auto space-y-5 sm:space-y-6">
            
            {/* Header Switcher */}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    mode === 'demo_signup'
                      ? 'bg-[#FFF0B3] text-[#171717] neo-border-sm'
                      : 'bg-[#D8EEDC] text-[#171717]'
                  }`}
                >
                  {mode === 'demo_signup' ? 'Demo Mode · No OTP' : 'Student Portal'}
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {mode === 'login' && 'Sign in to continue your streak'}
                  {mode === 'signup' && 'Create your student account'}
                  {mode === 'demo_signup' && 'Temporary showcase account'}
                  {mode === 'forgot_password' && 'Password recovery'}
                  {mode === 'reset_password' && 'Create a new password'}
                  {mode === 'verify_email' && 'Verify your student email'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#171717] dark:text-white">
                {mode === 'login' && 'Welcome Back, Coder'}
                {mode === 'signup' && 'Join DsaHack Today'}
                {mode === 'demo_signup' && 'Create Demo Account'}
                {mode === 'forgot_password' && 'Forgot Password'}
                {mode === 'reset_password' && 'Reset Your Password'}
                {mode === 'verify_email' && 'Check Your Email'}
              </h1>
            </div>

            {/* Active Demo Session Quick Resume Banner */}
            {existingDemoSession &&
              (mode === 'login' || mode === 'signup' || mode === 'demo_signup') && (
                <div className="p-3.5 rounded-xl bg-[#FFF0B3] neo-border-sm text-xs text-[#171717] space-y-2 shadow-[2px_2px_0px_0px_#171717]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-extrabold uppercase text-[10px] px-1.5 py-0.5 rounded bg-white neo-border-sm shrink-0">
                      Existing Demo Session
                    </span>
                    <span className="font-mono text-[11px] font-bold truncate max-w-full">
                      {existingDemoSession.email}
                    </span>
                  </div>
                  <p className="font-bold">
                    Active demo session found for {existingDemoSession.name}.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        launchDemoProfile(
                          existingDemoSession,
                          `Resumed Demo Mode as ${existingDemoSession.name}.`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#171717] text-white text-[11px] font-extrabold neo-btn"
                    >
                      Resume Demo
                    </button>
                    <button
                      type="button"
                      onClick={handleClearExistingDemo}
                      className="px-3 py-1.5 rounded-lg bg-white text-[#171717] neo-border-sm text-[11px] font-bold"
                    >
                      Clear Demo
                    </button>
                  </div>
                </div>
              )}

            {/* Prompt Notice for First-Time / Unauthenticated Access */}
            {redirectNotice && (
              <div role="status" aria-live="polite" className="p-3.5 rounded-xl bg-[#FFF0B3] neo-border-sm text-xs font-bold text-[#171717] flex items-center gap-2.5 shadow-[2px_2px_0px_0px_#171717]">
                <Sparkles className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
                <span>{redirectNotice}</span>
              </div>
            )}

            {/* Notification & Error Banners */}
            {statusMessage && (
              <div role="status" aria-live="polite" className="p-3 rounded-xl bg-[#D8EEDC] neo-border-sm text-xs font-bold text-[#171717] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div role="alert" aria-live="assertive" className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950/40 neo-border-sm text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-700 dark:text-rose-400 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* 1. SIGN IN FORM */}
            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@dsahack.dev"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot_password')}
                      className="text-xs font-bold text-[#171717] dark:text-white hover:underline"
                    >
                      Forgot?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In & Continue Streak</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                {/* OR Divider + Innovation Carnival Demo Mode Access */}
                <div className="relative flex items-center py-2">
                  <div className="grow border-t-2 border-gray-200 dark:border-gray-700"></div>
                  <span className="shrink mx-3 text-[11px] font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    OR
                  </span>
                  <div className="grow border-t-2 border-gray-200 dark:border-gray-700"></div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleContinueAsDemoUser}
                    className="w-full py-3.5 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2"
                  >
                    <span>🎓 Continue as Demo User</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('demo_signup')}
                    className="w-full py-2.5 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm font-bold text-xs neo-btn flex items-center justify-center gap-1.5"
                  >
                    <span>Create Demo Account</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* 2. SIGN UP FORM (Single Public Student Role Only) */}
            {mode === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="space-y-4">
                
                <div>
                  <label htmlFor="signup-fullname" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Chen"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                      <input
                        id="signup-password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full pl-10 pr-3 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-confirm-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                      <input
                        id="signup-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="w-full pl-10 pr-3 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 text-[11px] text-gray-600 dark:text-gray-400">
                  ⚡ <strong>Free Student Membership:</strong> Access all DSA topics, coding workspace, AI Mentor, contests, and personal revision notes.
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Student Account</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>

                {/* OR Divider + Quick Demo Access */}
                <div className="relative flex items-center py-2">
                  <div className="grow border-t-2 border-gray-200 dark:border-gray-700"></div>
                  <span className="shrink mx-3 text-[11px] font-extrabold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                    OR
                  </span>
                  <div className="grow border-t-2 border-gray-200 dark:border-gray-700"></div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleContinueAsDemoUser}
                    className="w-full py-3.5 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2"
                  >
                    <span>🎓 Continue as Demo User</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('demo_signup')}
                    className="w-full py-2.5 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm font-bold text-xs neo-btn flex items-center justify-center gap-1.5"
                  >
                    <span>Create Demo Account (No OTP)</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}

            {/* 2B. DEMO SIGNUP FORM (Local Temporary Showcase Session, No Supabase / No OTP) */}
            {mode === 'demo_signup' && (
              <form onSubmit={handleDemoSignupSubmit} noValidate className="space-y-4">
                <div className="p-3 rounded-xl bg-[#FFF0B3] neo-border-sm text-[11px] font-bold text-[#171717]">
                  🎓 <strong>Innovation Carnival Demo Mode:</strong> Creates a temporary in-browser demo session immediately with zero OTP and without writing to Supabase.
                </div>

                <div>
                  <label htmlFor="demo-fullname" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="demo-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Demo"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="demo-email" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="demo-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="judge@carnival.demo"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="demo-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                      <input
                        id="demo-password"
                        type="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        required
                        className="w-full pl-10 pr-3 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="demo-confirm-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                      <input
                        id="demo-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                        required
                        className="w-full pl-10 pr-3 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium focus:ring-2 focus:ring-[#F4A6C1]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-[#FFF0B3] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 mt-2"
                >
                  <span>Create Demo Account &amp; Enter Dashboard</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleContinueAsDemoUser}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border-sm text-xs font-extrabold neo-btn"
                  >
                    🎓 Instant Demo User
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm text-xs font-bold"
                  >
                    Use Real OTP Signup
                  </button>
                </div>
              </form>
            )}

            {/* 3. FORGOT PASSWORD */}
            {mode === 'forgot_password' && (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Enter your registered student email address and we will send a secure password recovery link via Supabase Auth.
                </p>

                <div>
                  <label htmlFor="forgot-email" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Your Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-500 dark:text-gray-400" aria-hidden="true" />
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@dsahack.dev"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Sending Reset Email...</span>
                    </>
                  ) : (
                    <span>Send Password Reset Link</span>
                  )}
                </button>
              </form>
            )}

            {/* 4. RESET PASSWORD (Reached after opening Supabase recovery link) */}
            {mode === 'reset_password' && (
              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    New Password
                  </label>
                  <input
                    id="reset-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="New secure password (min 6 chars)"
                    required
                    className="w-full px-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium"
                  />
                </div>

                <div>
                  <label htmlFor="reset-confirm-password" className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    id="reset-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    required
                    className="w-full px-4 py-3 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] text-sm text-[#171717] dark:text-white font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#F4A6C1] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Saving Password...</span>
                    </>
                  ) : (
                    <span>Save New Password</span>
                  )}
                </button>
              </form>
            )}

            {/* 5. EMAIL VERIFICATION (REAL 6-DIGIT SUPABASE OTP) */}
            {mode === 'verify_email' && (
              <form onSubmit={handleVerifyEmailSubmit} className="space-y-4">
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  Enter the 6-digit verification OTP sent to{' '}
                  <strong className="text-[#171717] dark:text-white">{email || 'your email'}</strong>{' '}
                  to confirm your student account.
                </p>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="otp-code-input"
                      className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300"
                    >
                      6-Digit Email OTP
                    </label>
                    <span className="text-[11px] font-bold text-gray-600 dark:text-gray-400">
                      {verificationCode.length}/6 digits
                    </span>
                  </div>
                  <input
                    id="otp-code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    value={verificationCode}
                    onChange={(e) =>
                      setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="000000"
                    maxLength={6}
                    required
                    className="w-full text-center tracking-[0.22em] xs:tracking-[0.35em] sm:tracking-[0.45em] text-lg sm:text-xl py-3 sm:py-3.5 rounded-xl neo-border-sm bg-[#FFF4E6]/50 dark:bg-[#1a1a1a] font-mono font-extrabold text-[#171717] dark:text-white focus:ring-2 focus:ring-[#F4A6C1]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || verificationCode.length !== 6}
                  className="w-full py-3.5 rounded-xl bg-[#D8EEDC] text-[#171717] neo-border font-extrabold text-sm neo-btn neo-shadow flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Verifying OTP...</span>
                    </>
                  ) : (
                    <span>Verify OTP</span>
                  )}
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={isResending || resendCooldown > 0}
                    className="w-full py-2.5 px-3 rounded-xl bg-white dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>
                      {isResending
                        ? 'Sending...'
                        : resendCooldown > 0
                        ? `Resend OTP in ${resendCooldown}s`
                        : 'Resend OTP'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#FFF4E6] dark:bg-[#1a1a1a] text-[#171717] dark:text-white neo-border-sm text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Change Email</span>
                  </button>
                </div>
              </form>
            )}

            {/* Bottom Toggle between Sign In / Sign Up */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-800 text-center text-xs text-gray-600 dark:text-gray-400">
              {mode === 'login' ? (
                <p>
                  Don't have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="font-extrabold text-[#171717] dark:text-white hover:underline"
                  >
                    Register as Student
                  </button>
                </p>
              ) : (
                <p>
                  Already registered?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-extrabold text-[#171717] dark:text-white hover:underline"
                  >
                    Sign In
                  </button>
                </p>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
