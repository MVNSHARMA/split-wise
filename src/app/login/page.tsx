'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { useTripStore } from '@/lib/store/useTripStore';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Waves,
  ArrowRight,
  LogOut,
  Sparkles,
} from 'lucide-react';

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialError = searchParams.get('error');

  const { currentUser, calculateOverallUserBalance, isLoaded } = useTripStore();
  const hasSupabase = isSupabaseConfigured();

  const [authTab, setAuthTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError || '');
  const [successMsg, setSuccessMsg] = useState('');

  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState('');

  const overallBalance = isLoaded ? calculateOverallUserBalance() : 0;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg('Please provide both email and password.');
      return;
    }

    setLoading(true);

    if (hasSupabase) {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          if (error.message.includes('Email not confirmed')) {
            setErrorMsg('Please check your inbox and verify your email before logging in.');
          } else {
            setErrorMsg(error.message);
          }
        } else if (data.session) {
          setSuccessMsg('Logged in successfully!');
          router.push('/');
          router.refresh();
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Login failed.');
      } finally {
        setLoading(false);
      }
    } else {
      setTimeout(() => {
        setSuccessMsg('Logged in via Local Mode!');
        setLoading(false);
        router.push('/');
      }, 600);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    if (hasSupabase) {
      try {
        const supabase = createClient();
        const redirectUrl = `${window.location.origin}/auth/callback`;

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: fullName.trim(),
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
        } else if (data.user) {
          setSuccessMsg(
            'Account created! A verification link has been sent to your email. Please verify before logging in.'
          );
          setEmail('');
          setPassword('');
          setFullName('');
          setAuthTab('login');
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Sign up failed.');
      } finally {
        setLoading(false);
      }
    } else {
      setTimeout(() => {
        setSuccessMsg('Account created locally!');
        setLoading(false);
      }, 600);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    if (!hasSupabase) {
      setErrorMsg('Supabase API keys are not configured in environment variables.');
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        setGoogleLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Google sign-in failed.');
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMsg('');
    if (!forgotEmail.trim()) return;

    setForgotLoading(true);
    try {
      const supabase = createClient();
      const redirectUrl = `${window.location.origin}/auth/reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail.trim(), {
        redirectTo: redirectUrl,
      });

      if (error) {
        setForgotMsg(`Error: ${error.message}`);
      } else {
        setForgotMsg('Password reset link sent! Check your email inbox.');
      }
    } catch (err: any) {
      setForgotMsg(err.message || 'Failed to send reset email.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleLogout = async () => {
    if (hasSupabase) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen">
      <Navbar currentUser={currentUser} overallBalance={overallBalance} />

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-semibold ${
            hasSupabase
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#2EC4B6]" />
            <div>
              <p className="font-bold text-sm">
                {hasSupabase
                  ? 'Production Supabase Auth & DB Active'
                  : 'Supabase Environment Keys Not Set'}
              </p>
              <p className="text-[11px] opacity-80 mt-0.5">
                {hasSupabase
                  ? 'All authentication, sessions, and RLS policies handled securely via Supabase Auth'
                  : 'Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable live Supabase Auth'}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-white/80 border border-current text-[10px] uppercase font-bold tracking-wider shrink-0">
            {hasSupabase ? 'Supabase Connected' : 'Local Mode'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-teal-500/20 shadow-xl space-y-6">
            <div className="flex items-center p-1 bg-slate-100 rounded-2xl">
              <button
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                  authTab === 'login'
                    ? 'bg-white text-[#1B4965] shadow-sm'
                    : 'text-slate-500 hover:text-[#1B4965]'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthTab('signup');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                  authTab === 'signup'
                    ? 'bg-white text-[#1B4965] shadow-sm'
                    : 'text-slate-500 hover:text-[#1B4965]'
                }`}
              >
                Create Account
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-xs text-slate-700 shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                {googleLoading ? (
                  <div className="w-4 h-4 border-2 border-[#1B4965] border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-xs font-semibold text-slate-400 uppercase">
                OR EMAIL
              </span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <form onSubmit={authTab === 'login' ? handleLogin : handleSignUp} className="space-y-4">
              {authTab === 'signup' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-[#2EC4B6]" />
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Rivera"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#2EC4B6]" />
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="alex@tripsplit.app"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#1B4965] flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-[#2EC4B6]" />
                    Password *
                  </label>
                  {authTab === 'login' && (
                    <button
                      type="button"
                      onClick={() => setIsForgotModalOpen(true)}
                      className="text-xs text-[#2EC4B6] hover:underline font-semibold"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>{authTab === 'login' ? 'Sign In' : 'Create Account'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="space-y-6">
            <div className="ocean-gradient-card rounded-3xl p-6 border border-teal-500/20 shadow-md">
              <div className="flex items-center gap-4">
                <img
                  src={
                    currentUser.avatar_url ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                  }
                  alt={currentUser.full_name}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-[#2EC4B6]"
                />
                <div>
                  <h3 className="font-bold text-lg text-[#1B4965]">{currentUser.full_name}</h3>
                  <p className="text-xs text-slate-500">{currentUser.email}</p>
                  <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] uppercase font-extrabold seaglass-badge">
                    Authenticated Session
                  </span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Session Security</span>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-teal-500/20 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-[#1B4965] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Supabase Security & RLS Features</span>
              </h3>
              <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside">
                <li>Email Verification required before active login.</li>
                <li>Secure bcrypt/argon password hashing handled strictly by Supabase Auth.</li>
                <li>Persistent JWT sessions stored across visits.</li>
                <li>Row Level Security (RLS) policies enforced on all 9 DB tables.</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-teal-500/20 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#1B4965] flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#2EC4B6]" />
                Reset Password
              </h3>
              <button onClick={() => setIsForgotModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Enter your email address and we'll send you a password reset link.
            </p>

            {forgotMsg && (
              <p
                className={`text-xs p-2.5 rounded-xl font-medium ${
                  forgotMsg.startsWith('Error')
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                {forgotMsg}
              </p>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-3">
              <input
                type="email"
                required
                placeholder="your.email@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-[#2EC4B6] focus:outline-none"
              />

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="w-1/2 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-1/2 py-2 rounded-xl bg-[#1B4965] hover:bg-[#2EC4B6] text-white text-xs font-semibold shadow transition-all flex items-center justify-center"
                >
                  {forgotLoading ? (
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FDF6E3]">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#2EC4B6] border-t-transparent"></div>
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
