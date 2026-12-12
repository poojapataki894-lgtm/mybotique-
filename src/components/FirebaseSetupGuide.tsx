import React from 'react';
import { CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { ADMIN_EMAIL, firebaseConfig, isFirebaseConfigured } from '../lib/firebase';

const SETUP_STEPS = [
  'Create a Firebase project in the Firebase Console (Spark Free plan — no billing required).',
  'Register a Web App in Project Settings and copy the Firebase SDK configuration.',
  'Populate VITE_FIREBASE_* variables in .env or keep the provisioned firebase-applet-config.json.',
  'In Firebase Console → Authentication → Sign-in method, enable Google Sign-In.',
  'In Authentication → Sign-in method, also enable Email/Password authentication.',
  'Create a Cloud Firestore database in Production Mode.',
  'Confirm the firebase npm package is installed (npm install firebase).',
  'Publish the provided firestore.rules file to enforce role-based security.',
  `Set the administrator email via VITE_ADMIN_EMAIL (currently "${ADMIN_EMAIL}") and ensure it matches firestore.rules.`,
  'Add your development and production hostnames under Authentication → Settings → Authorized domains.',
  'Deploy with npm run build and firebase deploy --only hosting (Spark plan compatible).',
];

export const MissingFirebaseConfigScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#232023] flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#F7E6E8] text-[#9E6367] flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-semibold">Firebase Configuration Required</h1>
            <p className="text-sm text-[#6E6566]">
              BoutiqueEase requires valid Firebase credentials before authenticating users or saving records.
            </p>
          </div>
        </div>
        <ol className="space-y-2.5 text-sm text-[#232023] list-decimal list-inside">
          {SETUP_STEPS.map((step, i) => (
            <li key={i} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

export const FirebaseSetupModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#232023]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 sm:p-8 space-y-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5D9C8] pb-4">
          <div>
            <h2 className="text-2xl font-display font-semibold text-[#232023]">
              Firebase Spark Plan Setup Guide
            </h2>
            <p className="text-sm text-[#6E6566] mt-1">
              Free-tier configuration checklist and current runtime status.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="p-2 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg p-4 text-xs">
          <div>
            <span className="text-[#6E6566] block">Project ID</span>
            <span className="font-mono text-[#232023] font-medium">
              {firebaseConfig.projectId || 'Not configured'}
            </span>
          </div>
          <div>
            <span className="text-[#6E6566] block">Configured Admin Email</span>
            <span className="font-mono text-[#232023] font-medium">{ADMIN_EMAIL}</span>
          </div>
          <div>
            <span className="text-[#6E6566] block">Firestore Database ID</span>
            <span className="font-mono text-[#232023] font-medium">
              {firebaseConfig.firestoreDatabaseId}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#2F6B48] shrink-0" />
            <span className="text-[#232023] font-medium">
              {isFirebaseConfigured ? 'SDK Connected (Spark Tier)' : 'Credentials Missing'}
            </span>
          </div>
        </div>

        <ol className="space-y-3 text-sm text-[#232023] list-decimal list-inside">
          {SETUP_STEPS.map((step, i) => (
            <li key={i} className="leading-relaxed text-[#3A353A]">
              {step}
            </li>
          ))}
        </ol>

        <div className="flex justify-end pt-2 border-t border-[#E5D9C8]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#383338] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
