import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[rgba(242,242,245,0.14)] bg-[#140E21] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                destructive
                  ? 'bg-[rgba(255,111,160,0.14)] text-[#FF6FA0]'
                  : 'bg-[rgba(201,184,255,0.14)] text-[#C9B8FF]'
              }`}
            >
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 id="confirm-modal-title" className="text-base font-semibold text-[#F2F2F5]">
                {title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[rgba(242,242,245,0.68)]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-[rgba(242,242,245,0.5)] transition-colors hover:bg-white/10 hover:text-[#F2F2F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-[rgba(242,242,245,0.14)] px-4 py-2 text-sm font-medium text-[#F2F2F5] transition-colors hover:bg-white/[0.06]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 ${
              destructive
                ? 'bg-[#FF6FA0] text-[#160710]'
                : 'bg-[#F2F2F5] text-[#07050C]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] left-4 right-4 z-50 flex items-center justify-between gap-2.5 rounded-xl border border-[rgba(242,242,245,0.16)] bg-[#140E21]/95 px-4 py-3 text-sm font-medium text-[#F2F2F5] shadow-2xl backdrop-blur-[16px] sm:left-auto sm:right-5 sm:max-w-sm sm:justify-start"
    >
      {toast.tone === 'error' ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-[#FF6FA0]" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C9B8FF]" />
      )}
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 rounded p-0.5 text-[rgba(242,242,245,0.5)] hover:text-[#F2F2F5]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
