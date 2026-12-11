import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-5 z-[140] flex flex-col gap-3 md:max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;
        const accentClass =
          toast.type === 'success'
            ? 'border-[#F5B800]/60 text-[#F5B800]'
            : toast.type === 'error'
              ? 'border-red-500/60 text-red-400'
              : 'border-[#2C2C2C] text-[#FFD54A]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto bg-[#161616] border ${accentClass} rounded-xl p-4 shadow-[0_16px_40px_rgba(0,0,0,0.75)] flex items-start gap-3 transition-all duration-300`}
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#F5F5F5]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#A8A8A8] mt-1 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(toast.id)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8A8A8] hover:text-[#F5F5F5] rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
