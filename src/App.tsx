import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MissingFirebaseConfigScreen } from './components/FirebaseSetupGuide';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErpDataProvider } from './contexts/ErpDataContext';
import { isFirebaseConfigured } from './lib/firebase';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { LandingPage } from './pages/LandingPage';

function AppRouter() {
  const { user, role, authReady } = useAuth();
  const [view, setView] = useState<'landing' | 'auth'>('landing');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  if (!isFirebaseConfigured) {
    return <MissingFirebaseConfigScreen />;
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#0F172A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">Loading BoutiqueEase ERP...</p>
        </div>
      </div>
    );
  }

  if (user && role === 'admin') {
    return <AdminDashboard />;
  }

  if (user && role === 'customer') {
    return <CustomerDashboard />;
  }

  if (view === 'auth') {
    return <AuthPage initialMode={authMode} onBackHome={() => setView('landing')} />;
  }

  return (
    <LandingPage
      onNavigateAuth={(mode) => {
        setAuthMode(mode);
        setView('auth');
      }}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ErpDataProvider>
          <AppRouter />
        </ErpDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
