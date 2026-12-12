import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { ADMIN_EMAIL, auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import {
  createUserProfile,
  getUserProfile,
  updateUserProfile,
  upsertSelfCustomerProfile,
} from '../lib/firestoreService';
import type { UserProfile, UserRole } from '../types/boutique';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerCustomer: (params: {
    name: string;
    email: string;
    password: string;
    phone: string;
    address: string;
  }) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || 'Authentication failed.';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Please enable it under Authentication → Sign-in method (see Firebase Setup Guide).';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters long.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not yet authorized in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  return message;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveUserSession = async (firebaseUser: User | null) => {
    if (!firebaseUser || !isFirebaseConfigured) {
      setUser(null);
      setProfile(null);
      setRole(null);
      setAuthReady(true);
      return;
    }

    setUser(firebaseUser);
    const emailLower = (firebaseUser.email || '').toLowerCase();
    const isBootstrappedAdmin = Boolean(firebaseUser.emailVerified && emailLower === ADMIN_EMAIL);

    let isAdminDoc = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      isAdminDoc = adminSnap.exists() && firebaseUser.emailVerified;
    } catch {
      isAdminDoc = false;
    }

    const effectiveRole: UserRole = isBootstrappedAdmin || isAdminDoc ? 'admin' : 'customer';

    try {
      let existingProfile = await getUserProfile(firebaseUser.uid);
      if (!existingProfile) {
        const displayName = firebaseUser.displayName || emailLower.split('@')[0] || 'Boutique Guest';
        await createUserProfile({
          uid: firebaseUser.uid,
          email: emailLower,
          displayName,
          role: effectiveRole,
          customerId: effectiveRole === 'customer' ? firebaseUser.uid : '',
          phone: '',
          address: '',
        });
        if (effectiveRole === 'customer') {
          await upsertSelfCustomerProfile({
            uid: firebaseUser.uid,
            name: displayName,
            email: emailLower,
            phone: 'Not provided',
            address: '',
          });
        }
        existingProfile = await getUserProfile(firebaseUser.uid);
      } else if (existingProfile.role !== effectiveRole && isBootstrappedAdmin) {
        await updateUserProfile(firebaseUser.uid, {});
      }

      setProfile(existingProfile);
      setRole(effectiveRole);
    } catch (err) {
      console.error('Failed to synchronize user profile:', err);
      setProfile({
        uid: firebaseUser.uid,
        email: emailLower,
        displayName: firebaseUser.displayName || 'Boutique User',
        role: effectiveRole,
      });
      setRole(effectiveRole);
    } finally {
      setAuthReady(true);
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      void resolveUserSession(firebaseUser);
    });
    return unsub;
  }, []);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const registerCustomer = async (params: {
    name: string;
    email: string;
    password: string;
    phone: string;
    address: string;
  }) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
      await updateProfile(cred.user, { displayName: params.name.trim() });
      const emailLower = params.email.trim().toLowerCase();
      const isBootstrappedAdmin = Boolean(cred.user.emailVerified && emailLower === ADMIN_EMAIL);
      const assignedRole: UserRole = isBootstrappedAdmin ? 'admin' : 'customer';

      await createUserProfile({
        uid: cred.user.uid,
        email: emailLower,
        displayName: params.name.trim(),
        role: assignedRole,
        customerId: cred.user.uid,
        phone: params.phone.trim(),
        address: params.address.trim(),
      });
      await upsertSelfCustomerProfile({
        uid: cred.user.uid,
        name: params.name.trim(),
        email: emailLower,
        phone: params.phone.trim(),
        address: params.address.trim(),
      });
      await resolveUserSession(cred.user);
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const resetPassword = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const logout = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const refreshProfile = async () => {
    if (auth?.currentUser) {
      await resolveUserSession(auth.currentUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        authReady,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithGoogle,
        loginWithEmail,
        registerCustomer,
        resetPassword,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
