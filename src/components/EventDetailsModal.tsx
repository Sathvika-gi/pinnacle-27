import { useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { X, ArrowUpRight, Users, IndianRupee } from 'lucide-react';
import { SymposiumEvent } from '../types';

interface EventDetailsModalProps {
  event: SymposiumEvent | null;
  onClose: () => void;
  onRegister: (event: SymposiumEvent) => void;
}

export function EventDetailsModal({
  event,
  onClose,
  onRegister,
}: EventDetailsModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!event) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event, onClose]);

  return (
    <AnimatePresence>
      {event && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Mobile Bottom Sheet / Desktop Modal */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: 32 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-[#2C2C2C] bg-[#161616] shadow-[0_28px_80px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span
                aria-hidden="true"
                className="w-10 h-1 rounded-full bg-[#2C2C2C]"
              />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 sm:px-8 pt-3 sm:pt-7 pb-4 sm:pb-5 border-b border-[#2C2C2C] shrink-0">
              <div className="space-y-1">
                <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                  {event.categoryLabel}
                  {event.subtitle ? ` · ${event.subtitle}` : ''}
                </p>
                <h2
                  id="event-modal-title"
                  className="font-display text-xl sm:text-3xl font-extrabold text-[#F5F5F5]"
                >
                  {event.name}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Close event details"
                onClick={onClose}
                className="w-11 h-11 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6">
              {/* Key Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 flex items-center gap-3">
                  <Users className="w-5 h-5 text-[#F5B800] shrink-0" />
                  <div>
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                      Team Size
                    </p>
                    <p className="text-sm font-semibold text-[#F5F5F5] tabular-nums">
                      {event.teamSizeLabel}
                    </p>
                  </div>
                </div>
                <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 flex items-center gap-3">
                  <IndianRupee className="w-5 h-5 text-[#F5B800] shrink-0" />
                  <div>
                    <p className="font-mono-tech text-[11px] uppercase tracking-wider text-[#A8A8A8]">
                      Registration Fee
                    </p>
                    <p className="text-sm font-semibold text-[#FFD54A] tabular-nums">
                      {event.feeLabel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                  Event Overview
                </h3>
                <p className="text-sm sm:text-base text-[#F5F5F5]/90 leading-relaxed whitespace-pre-line">
                  {event.fullDescription}
                </p>
              </div>

              {/* Rules (when available) */}
              {event.rules && event.rules.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                    Rules &amp; Guidelines
                  </h3>
                  <ul className="space-y-2 text-sm text-[#A8A8A8]">
                    {event.rules.map((rule) => (
                      <li key={rule} className="flex items-start gap-2.5">
                        <span className="text-[#F5B800] font-bold">·</span>
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Evaluation Criteria (when available) */}
              {event.evaluationCriteria && event.evaluationCriteria.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                    Evaluation Criteria
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[#A8A8A8]">
                    {event.evaluationCriteria.map((criterion) => (
                      <li key={criterion} className="flex items-start gap-2.5">
                        <span className="text-[#F5B800] font-bold">·</span>
                        <span>{criterion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Pending Technical Rules Notice */}
              {event.statusNote && (
                <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 text-xs sm:text-sm text-[#A8A8A8]">
                  {event.statusNote}
                </div>
              )}
            </div>

            {/* Sticky Bottom Sheet Footer */}
            <div className="px-5 sm:px-8 pt-4 sm:pt-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 border-t border-[#2C2C2C] bg-[#161616] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <p className="text-xs text-[#A8A8A8] text-center sm:text-left">
                Spot registration will also be available at the venue.
              </p>
              <div className="grid grid-cols-2 sm:flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#2C2C2C] text-xs font-semibold text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRegister(event);
                  }}
                  className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] transition-colors"
                >
                  <span>Register Now</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
