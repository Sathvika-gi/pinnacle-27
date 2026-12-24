import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<
  ToastMessage['type'],
  {
    container: string;
    iconWrap: string;
    title: string;
    desc: string;
    close: string;
    progress: string;
  }
> = {
  success: {
    container:
      'bg-[#0B2418]/95 border-emerald-400/75 shadow-[0_18px_48px_rgba(16,185,129,0.28)]',
    iconWrap: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300',
    title: 'text-emerald-50',
    desc: 'text-emerald-100/80',
    close: 'text-emerald-200/70 hover:text-emerald-50 hover:bg-emerald-500/15',
    progress: 'bg-emerald-400',
  },
  error: {
    container:
      'bg-[#2A0E12]/95 border-red-400/75 shadow-[0_18px_48px_rgba(239,68,68,0.26)]',
    iconWrap: 'bg-red-500/20 border-red-400/50 text-red-300',
    title: 'text-red-50',
    desc: 'text-red-100/80',
    close: 'text-red-200/70 hover:text-red-50 hover:bg-red-500/15',
    progress: 'bg-red-400',
  },
  info: {
    container:
      'bg-[#241C07]/95 border-[#F5B800]/70 shadow-[0_18px_48px_rgba(245,184,0,0.2)]',
    iconWrap: 'bg-[#F5B800]/20 border-[#F5B800]/50 text-[#FFD54A]',
    title: 'text-[#FFF8E1]',
    desc: 'text-[#FFE8A3]/80',
    close: 'text-[#FFE8A3]/70 hover:text-[#FFF8E1] hover:bg-[#F5B800]/15',
    progress: 'bg-[#F5B800]',
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:left-auto md:right-5 z-[180] flex flex-col gap-3 md:max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? AlertCircle
                : Info;
          const style = TOAST_STYLES[toast.type];

          return (
            <motion.div
              key={toast.id}
              layout={!prefersReduced}
              role="status"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : toast.type === 'success'
                    ? { opacity: 0, y: 28, scale: 0.9 }
                    : { opacity: 0, x: 24, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: 36, scale: 0.94, transition: { duration: 0.2 } }
              }
              transition={
                prefersReduced
                  ? { duration: 0.15 }
                  : toast.type === 'success'
                    ? { type: 'spring', stiffness: 420, damping: 24 }
                    : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
              }
              className={`relative pointer-events-auto border backdrop-blur-md rounded-xl p-4 flex items-start gap-3 overflow-hidden ${style.container}`}
            >
              <motion.div
                initial={
                  prefersReduced
                    ? false
                    : toast.type === 'success'
                      ? { scale: 0.4, rotate: -15 }
                      : { scale: 0.85 }
                }
                animate={{ scale: 1, rotate: 0 }}
                transition={
                  toast.type === 'success'
                    ? { type: 'spring', stiffness: 460, damping: 18, delay: 0.08 }
                    : { duration: 0.2 }
                }
                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${style.iconWrap}`}
              >
                <Icon className="w-5 h-5" />
              </motion.div>

              <div className="flex-1 min-w-0 pt-0.5">
                <p className={`text-sm font-bold leading-snug ${style.title}`}>
                  {toast.title}
                </p>
                {toast.description && (
                  <p className={`text-xs mt-1 leading-relaxed break-words ${style.desc}`}>
                    {toast.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                className={`min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg transition-colors shrink-0 ${style.close}`}
              >
                <X className="w-4 h-4" />
              </button>

              {!prefersReduced && (
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: 5, ease: 'linear' }}
                  style={{ transformOrigin: 'left' }}
                  className={`absolute bottom-0 left-0 right-0 h-[3px] opacity-85 ${style.progress}`}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
