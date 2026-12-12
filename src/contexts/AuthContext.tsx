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

export type AuthSource = 'firebase' | 'demo' | null;

export const DEMO_CREDENTIALS = {
  admin: {
    email: 'admin@boutiqueease.demo',
    password: 'Admin@123',
    uid: 'demo_admin_uid',
    displayName: 'Pooja Pataki (Demo Admin)',
  },
  customer: {
    email: 'customer@boutiqueease.demo',
    password: 'Customer@123',
    uid: 'demo_customer_uid',
    customerId: 'demo_cust_01',
    displayName: 'Ananya Sharma',
  },
} as const;

const DEMO_SESSION_KEY = 'boutiqueease_demo_session_v1';

export interface AppSessionUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

interface AuthContextValue {
  user: AppSessionUser | null;
  profile: UserProfile | null;
  role: UserRole | null;
  authSource: AuthSource;
  isDemoMode: boolean;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginDemo: (email: string, password: string) => Promise<void>;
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
  updateDemoProfileLocal: (updates: { displayName?: string; phone?: string; address?: string }) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || 'Authentication failed.';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In or Demo Mode below.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Invalid email or password. For Demo accounts, use the Explore Demo Login tab.';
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

function buildDemoSession(demoRole: UserRole): {
  user: AppSessionUser;
  profile: UserProfile;
  role: UserRole;
} {
  if (demoRole === 'admin') {
    return {
      user: {
        uid: DEMO_CREDENTIALS.admin.uid,
        email: DEMO_CREDENTIALS.admin.email,
        displayName: DEMO_CREDENTIALS.admin.displayName,
        emailVerified: true,
      },
      profile: {
        uid: DEMO_CREDENTIALS.admin.uid,
        email: DEMO_CREDENTIALS.admin.email,
        displayName: DEMO_CREDENTIALS.admin.displayName,
        role: 'admin',
        phone: '+91 22 4901 8820',
        address: 'Mumbai Flagship — Kala Ghoda',
      },
      role: 'admin',
    };
  }
  return {
    user: {
      uid: DEMO_CREDENTIALS.customer.uid,
      email: DEMO_CREDENTIALS.customer.email,
      displayName: DEMO_CREDENTIALS.customer.displayName,
      emailVerified: true,
    },
    profile: {
      uid: DEMO_CREDENTIALS.customer.uid,
      email: DEMO_CREDENTIALS.customer.email,
      displayName: DEMO_CREDENTIALS.customer.displayName,
      role: 'customer',
      customerId: DEMO_CREDENTIALS.customer.customerId,
      phone: '+91 98201 44510',
      address: '14 Pali Hill, Bandra West, Mumbai 400050',
    },
    role: 'customer',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppSessionUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [authSource, setAuthSource] = useState<AuthSource>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveFirebaseSession = async (firebaseUser: User | null) => {
    const storedDemo = localStorage.getItem(DEMO_SESSION_KEY) as UserRole | null;
    if (!firebaseUser && (storedDemo === 'admin' || storedDemo === 'customer')) {
      const demo = buildDemoSession(storedDemo);
      setUser(demo.user);
      setProfile(demo.profile);
      setRole(demo.role);
      setAuthSource('demo');
      setAuthReady(true);
      return;
    }

    if (!firebaseUser || !isFirebaseConfigured) {
      setUser(null);
      setProfile(null);
      setRole(null);
      setAuthSource(null);
      setAuthReady(true);
      return;
    }

    localStorage.removeItem(DEMO_SESSION_KEY);
    setAuthSource('firebase');

    const emailLower = (firebaseUser.email || '').toLowerCase();
    setUser({
      uid: firebaseUser.uid,
      email: emailLower,
      displayName: firebaseUser.displayName || emailLower.split('@')[0] || 'Boutique User',
      emailVerified: firebaseUser.emailVerified,
    });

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
    const storedDemo = localStorage.getItem(DEMO_SESSION_KEY) as UserRole | null;
    if (storedDemo === 'admin' || storedDemo === 'customer') {
      const demo = buildDemoSession(storedDemo);
      setUser(demo.user);
      setProfile(demo.profile);
      setRole(demo.role);
      setAuthSource('demo');
      setAuthReady(true);
    }

    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      void resolveFirebaseSession(firebaseUser);
    });
    return unsub;
  }, []);

  const loginWithGoogle = async () => {
    setAuthError(null);
    localStorage.removeItem(DEMO_SESSION_KEY);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    // Allow direct demo sign-in if the user types demo credentials into the standard email form
    if (
      cleanEmail === DEMO_CREDENTIALS.admin.email ||
      cleanEmail === DEMO_CREDENTIALS.customer.email
    ) {
      await loginDemo(cleanEmail, password);
      return;
    }
    localStorage.removeItem(DEMO_SESSION_KEY);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setAuthError(friendlyAuthError(err));
      throw err;
    }
  };

  const loginDemo = async (email: string, password: string) => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    let targetRole: UserRole | null = null;
    if (
      cleanEmail === DEMO_CREDENTIALS.admin.email &&
      password === DEMO_CREDENTIALS.admin.password
    ) {
      targetRole = 'admin';
    } else if (
      cleanEmail === DEMO_CREDENTIALS.customer.email &&
      password === DEMO_CREDENTIALS.customer.password
    ) {
      targetRole = 'customer';
    }

    if (!targetRole) {
      const msg =
        'Invalid demo credentials. Use admin@boutiqueease.demo / Admin@123 or customer@boutiqueease.demo / Customer@123.';
      setAuthError(msg);
      throw new Error(msg);
    }

    if (auth?.currentUser) {
      await signOut(auth).catch(() => undefined);
    }

    localStorage.setItem(DEMO_SESSION_KEY, targetRole);
    const demo = buildDemoSession(targetRole);
    setUser(demo.user);
    setProfile(demo.profile);
    setRole(demo.role);
    setAuthSource('demo');
    setAuthReady(true);
  };

  const registerCustomer = async (params: {
    name: string;
    email: string;
    password: string;
    phone: string;
    address: string;
  }) => {
    setAuthError(null);
    localStorage.removeItem(DEMO_SESSION_KEY);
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
      await resolveFirebaseSession(cred.user);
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
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (authSource === 'demo') {
      setUser(null);
      setProfile(null);
      setRole(null);
      setAuthSource(null);
      return;
    }
    if (auth) {
      await signOut(auth);
    }
  };

  const refreshProfile = async () => {
    if (authSource === 'demo') return;
    if (auth?.currentUser) {
      await resolveFirebaseSession(auth.currentUser);
    }
  };

  const updateDemoProfileLocal = (updates: {
    displayName?: string;
    phone?: string;
    address?: string;
  }) => {
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: updates.displayName ?? prev.displayName,
            phone: updates.phone ?? prev.phone,
            address: updates.address ?? prev.address,
          }
        : prev
    );
    if (updates.displayName) {
      setUser((prev) => (prev ? { ...prev, displayName: updates.displayName! } : prev));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        authSource,
        isDemoMode: authSource === 'demo',
        authReady,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithGoogle,
        loginWithEmail,
        loginDemo,
        registerCustomer,
        resetPassword,
        logout,
        refreshProfile,
        updateDemoProfileLocal,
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
