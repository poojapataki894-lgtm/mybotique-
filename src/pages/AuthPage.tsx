import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  HelpCircle,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { FirebaseSetupModal } from '../components/FirebaseSetupGuide';
import { DEMO_CREDENTIALS, useAuth } from '../contexts/AuthContext';
import { ADMIN_EMAIL } from '../lib/firebase';
import { BoutiqueLogoMark } from './LandingPage';

type AuthMode = 'login' | 'register' | 'reset';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onBackHome: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode = 'login', onBackHome }) => {
  const {
    loginWithGoogle,
    loginWithEmail,
    loginDemo,
    registerCustomer,
    resetPassword,
    authError,
    clearAuthError,
  } = useAuth();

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
      // handled by context
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLaunch = async (target: 'admin' | 'customer') => {
    setLocalError(null);
    clearAuthError();
    setSubmitting(true);
    try {
      const creds = target === 'admin' ? DEMO_CREDENTIALS.admin : DEMO_CREDENTIALS.customer;
      await loginDemo(creds.email, creds.password);
    } catch {
      // handled by context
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <div className="flex items-center gap-2.5 font-semibold text-lg tracking-tight text-slate-900">
            <BoutiqueLogoMark className="w-6 h-6" />
            <span>BoutiqueEase ERP</span>
          </div>
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Setup Guide</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Option 1: Real Firebase Account Sign-In */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">
                Production Account Access
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                {mode === 'login' && 'Sign in to BoutiqueEase'}
                {mode === 'register' && 'Create Client Account'}
                {mode === 'reset' && 'Reset Password'}
              </h1>
              <p className="text-sm text-slate-500">
                {mode === 'login' &&
                  'Authenticate with Google or email to access live Cloud Firestore boutique data.'}
                {mode === 'register' &&
                  'Register as a boutique client to track custom orders, measurements, and invoices.'}
                {mode === 'reset' && 'Enter your email address to receive a Firebase password reset link.'}
              </p>
            </div>

            {mode !== 'reset' && (
              <div className="flex p-1 bg-slate-100 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`flex-1 py-2 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`flex-1 py-2 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Customer Sign Up
                </button>
              </div>
            )}

            {displayError && (
              <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
                {displayError}
              </div>
            )}

            {resetSent && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Password reset email sent. Please check your inbox and spam folder.</span>
              </div>
            )}

            {mode !== 'reset' && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogle}
                  className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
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
                  <span className="w-full border-t border-slate-200" />
                  <span className="px-3 bg-white text-xs text-slate-400 whitespace-nowrap">
                    or continue with email
                  </span>
                  <span className="w-full border-t border-slate-200" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Sharma"
                      className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98201 44510"
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        City / Address
                      </label>
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Bandra West, Mumbai"
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@boutique.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-medium text-slate-700">Password</label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs text-indigo-600 hover:underline cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting
                  ? 'Authenticating...'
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
                className="w-full text-center text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
              >
                Return to Sign In
              </button>
            )}

            <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
              <p>
                Public sign-up assigns a strict <span className="font-semibold text-slate-800">Customer</span>{' '}
                role enforced by Firestore Security Rules.
              </p>
              <p>
                Owner admin access is verified for{' '}
                <span className="font-mono text-slate-800">{ADMIN_EMAIL}</span>.
              </p>
            </div>
          </div>

          {/* Option 2: Explore Demo ERP Mode */}
          <div className="lg:col-span-5 bg-[#0F172A] text-white rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
                <Sparkles className="w-4 h-4" />
                <span>Built-In Demo Mode</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Explore Full Boutique ERP</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Preview the complete commercial ERP with preloaded sample Indian records—15 clients, 22
                orders, POS catalog, measurements, suppliers, purchases, expenses, and ₹ financials.
              </p>

              <div className="space-y-3 pt-2">
                {/* Demo Admin Card */}
                <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-white">
                        <ShieldCheck className="w-4 h-4 text-orange-400" />
                        <span>Demo Admin (Owner ERP)</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Access all 15 ERP modules, POS billing, Design Studio &amp; P&amp;L.
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-900/80 rounded-md px-3 py-2 text-xs font-mono text-slate-200 space-y-1">
                    <div>Email: {DEMO_CREDENTIALS.admin.email}</div>
                    <div>Pass: {DEMO_CREDENTIALS.admin.password}</div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDemoLaunch('admin')}
                    className="w-full py-2 px-3 text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Launch Demo Admin ERP
                  </button>
                </div>

                {/* Demo Customer Card */}
                <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4 space-y-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <UserCheck className="w-4 h-4 text-indigo-400" />
                      <span>Demo Customer Portal</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      View Ananya Sharma&apos;s orders, stitching stages, measurements &amp; PDFs.
                    </p>
                  </div>
                  <div className="bg-slate-900/80 rounded-md px-3 py-2 text-xs font-mono text-slate-200 space-y-1">
                    <div>Email: {DEMO_CREDENTIALS.customer.email}</div>
                    <div>Pass: {DEMO_CREDENTIALS.customer.password}</div>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleDemoLaunch('customer')}
                    className="w-full py-2 px-3 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Launch Demo Customer Portal
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-4 leading-relaxed">
              Demo Mode runs locally in browser storage (<span className="font-mono text-slate-300">DEMO DATA – Sample Records</span>)
              and is strictly isolated from real Firestore customer records.
            </p>
          </div>
        </div>
      </main>

      <FirebaseSetupModal open={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
};
