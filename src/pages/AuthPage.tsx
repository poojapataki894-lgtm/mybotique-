import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, HelpCircle, Lock, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { FirebaseSetupModal } from '../components/FirebaseSetupGuide';
import { ADMIN_EMAIL } from '../lib/firebase';
import { BoutiqueLogoMark } from './LandingPage';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onBackHome: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login', onBackHome }) => {
  const { loginWithGoogle, loginWithEmail, registerCustomer, resetPassword, authError, clearAuthError } =
    useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const switchMode = (next: AuthMode) => {
    clearAuthError();
    setLocalError(null);
    setResetSent(false);
    setMode(next);
  };

  const handleGoogle = async () => {
    setLocalError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch {
      // handled by context authError
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setResetSent(false);

    if (!email.trim()) {
      setLocalError('Please enter your email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await resetPassword(email);
        setResetSent(true);
      } catch {
        // handled by context
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register' && (!name.trim() || !phone.trim())) {
      setLocalError('Full name and phone number are required to register.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerCustomer({ name, email, password, phone, address });
      }
    } catch {
      // handled by context
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#232023] flex flex-col">
      <header className="border-b border-[#E5D9C8] bg-[#FAF7F2]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#6E6566] hover:text-[#232023] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2 font-display text-xl font-semibold">
            <BoutiqueLogoMark className="w-6 h-6" />
            <span>BoutiqueEase</span>
          </div>
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E6566] hover:text-[#232023] cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Setup Guide</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-7 sm:p-9 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-3xl font-display font-semibold text-[#232023]">
              {mode === 'login' && 'Welcome back'}
              {mode === 'register' && 'Create client account'}
              {mode === 'reset' && 'Reset your password'}
            </h1>
            <p className="text-sm text-[#6E6566]">
              {mode === 'login' && 'Sign in to access your BoutiqueEase dashboard or client portal.'}
              {mode === 'register' && 'Register as a customer to view orders, measurements, and invoices.'}
              {mode === 'reset' && 'Enter your registered email and we will send a password reset link.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="flex p-1 bg-[#EFE7DC] rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-[#FFFDFB] text-[#232023] shadow-sm' : 'text-[#6E6566]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-[#FFFDFB] text-[#232023] shadow-sm' : 'text-[#6E6566]'
                }`}
              >
                Customer Sign Up
              </button>
            </div>
          )}

          {displayError && (
            <div className="p-3.5 rounded-lg bg-[#FDF6F7] border border-[#E4B8BD] text-xs text-[#7D2830] leading-relaxed">
              {displayError}
            </div>
          )}

          {resetSent && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F4FAF6] border border-[#B9D4C2] text-xs text-[#1F4A31]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Password reset email sent. Check your inbox and spam folder.</span>
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogle}
                className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg hover:bg-[#EFE7DC] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center justify-center">
                <span className="w-full border-t border-[#E5D9C8]" />
                <span className="px-3 bg-[#FFFDFB] text-xs text-[#6E6566] whitespace-nowrap">
                  or with email
                </span>
                <span className="w-full border-t border-[#E5D9C8]" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#232023] mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98201 44510"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#232023] mb-1.5">City / Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Bandra West, Mumbai"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#232023] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-[#232023]">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs text-[#9E6367] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Customer Account'
                    : 'Send Reset Link'}
            </button>
          </form>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-center text-xs font-medium text-[#9E6367] hover:underline cursor-pointer"
            >
              Return to Sign In
            </button>
          )}

          <div className="pt-4 border-t border-[#E5D9C8] text-[11px] text-[#6E6566] space-y-1">
            <p>
              Public sign-up always provisions a <span className="font-medium text-[#232023]">Customer</span>{' '}
              role enforced by Firestore Security Rules.
            </p>
            <p>
              Owner admin access is verified for <span className="font-mono text-[#232023]">{ADMIN_EMAIL}</span>.
            </p>
          </div>
        </div>
      </main>

      <FirebaseSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
};
