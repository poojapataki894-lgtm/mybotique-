import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

export const ToastBanner: React.FC<{
  toast: ToastMessage | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 max-w-md flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm ${
        isSuccess
          ? 'bg-[#FFFDFB] border-[#B9D4C2] text-[#1F4A31]'
          : 'bg-[#FFFDFB] border-[#E4B8BD] text-[#7D2830]'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#2F6B48]" />
      ) : (
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-[#9E3B42]" />
      )}
      <span className="flex-1 leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-0.5 rounded hover:bg-black/5"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
