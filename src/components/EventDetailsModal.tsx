import { useEffect, useRef, TouchEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  X,
  ArrowUpRight,
  CheckCircle2,
  Users,
  IndianRupee,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  User,
} from 'lucide-react';
import { SymposiumEvent } from '../types';

interface EventDetailsModalProps {
  event: SymposiumEvent | null;
  isRegistered?: boolean;
  onClose: () => void;
  onRegister: (event: SymposiumEvent) => void;
  onViewDashboard?: () => void;
  events?: SymposiumEvent[];
  currentIndex?: number;
  onNavigateEvent?: (nextIndex: number) => void;
}

export function EventDetailsModal({
  event,
  isRegistered = false,
  onClose,
  onRegister,
  onViewDashboard,
  events,
  currentIndex = 0,
  onNavigateEvent,
}: EventDetailsModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const prefersReduced = useReducedMotion();

  const total = events?.length ?? 0;
  const canNavigate = Boolean(events && total > 1 && onNavigateEvent);
  const hasPrev = canNavigate && currentIndex > 0;
  const hasNext = canNavigate && currentIndex < total - 1;

  useEffect(() => {
    if (!event) return;
    closeBtnRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev && onNavigateEvent) {
        e.preventDefault();
        onNavigateEvent(currentIndex - 1);
      } else if (e.key === 'ArrowRight' && hasNext && onNavigateEvent) {
        e.preventDefault();
        onNavigateEvent(currentIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event, onClose, hasPrev, hasNext, currentIndex, onNavigateEvent]);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!canNavigate) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!canNavigate || !touchStartRef.current || !onNavigateEvent) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && hasNext) onNavigateEvent(currentIndex + 1);
      if (dx > 0 && hasPrev) onNavigateEvent(currentIndex - 1);
    }
  };

  const participationType =
    event && event.maxMembers === 1 ? 'Individual (Solo)' : 'Team Participation';

  const eligibilityNote = event
    ? event.requiresInGameId
      ? 'College participants · Valid In-Game ID required'
      : event.hasFormatChoice
        ? 'College participants · Singles or Doubles'
        : 'Open to inter-collegiate participants'
    : '';

  return (
    <AnimatePresence>
      {event && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
          style={{ perspective: 1200 }}
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center sm:p-6"
        >
          {/* Darkened & Blurred Backdrop */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* 3D Card-Flip Modal */}
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, rotateY: 88, scale: 0.9 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, rotateY: 0, scale: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, rotateY: -88, scale: 0.9 }
            }
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative z-10 w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border-t sm:border border-[#F5B800]/55 bg-[#141414] shadow-[0_0_80px_-15px_rgba(245,184,0,0.42)] overflow-hidden"
          >
            {/* Top gold accent */}
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-transparent via-[#FFD54A] to-transparent"
            />

            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
              <span aria-hidden="true" className="w-10 h-1 rounded-full bg-[#2C2C2C]" />
            </div>

            {/* Header with Optional In-Popup Prev/Next Counter */}
            <div className="flex items-start justify-between gap-4 px-5 sm:px-8 pt-3 sm:pt-7 pb-4 sm:pb-5 border-b border-[#2C2C2C] shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                  <span>
                    {event.categoryLabel}
                    {event.subtitle ? ` · ${event.subtitle}` : ''}
                  </span>
                  {canNavigate && (
                    <span className="text-[#FFD54A] tabular-nums">
                      · {String(currentIndex + 1).padStart(2, '0')} /{' '}
                      {String(total).padStart(2, '0')}
                    </span>
                  )}
                  {isRegistered && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 uppercase tracking-wider text-[10px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Registered</span>
                    </span>
                  )}
                </div>
                <h2
                  id="event-modal-title"
                  className="font-display text-xl sm:text-3xl font-extrabold text-[#F5F5F5]"
                >
                  {event.name}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {canNavigate && (
                  <div className="hidden sm:flex items-center gap-1.5 mr-1">
                    <button
                      type="button"
                      aria-label="Previous event"
                      disabled={!hasPrev}
                      onClick={() => hasPrev && onNavigateEvent?.(currentIndex - 1)}
                      className="w-10 h-10 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-35 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next event"
                      disabled={!hasNext}
                      onClick={() => hasNext && onNavigateEvent?.(currentIndex + 1)}
                      className="w-10 h-10 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] flex items-center justify-center text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] disabled:opacity-35 disabled:pointer-events-none transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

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
            </div>

            {/* Scrollable Body */}
            <AnimatePresence mode="wait">
              <motion.div
                key={event.id}
                initial={prefersReduced ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, x: -16 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6"
              >
                {/* Overview Banner */}
                <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 space-y-1">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#F5B800]">
                    Overview
                  </p>
                  <p className="text-sm text-[#F5F5F5]/95 leading-relaxed">
                    {event.shortDescription}
                  </p>
                </div>

                {/* Structured Specs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#161616] border border-[#2C2C2C] flex items-center justify-center text-[#F5B800] shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                        Participation Type
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-[#F5F5F5]">
                        {participationType}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#161616] border border-[#2C2C2C] flex items-center justify-center text-[#F5B800] shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                        Team Size
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-[#F5F5F5] tabular-nums">
                        {event.teamSizeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#161616] border border-[#2C2C2C] flex items-center justify-center text-[#F5B800] shrink-0">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                        Registration Fee
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-[#FFD54A] tabular-nums">
                        {event.feeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#161616] border border-[#2C2C2C] flex items-center justify-center text-[#F5B800] shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                        Eligibility
                      </p>
                      <p className="text-xs sm:text-sm font-semibold text-[#F5F5F5]">
                        {eligibilityNote}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Full Description */}
                <div className="space-y-2">
                  <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                    Event Brief &amp; Description
                  </h3>
                  <p className="text-sm sm:text-base text-[#F5F5F5]/90 leading-relaxed whitespace-pre-line">
                    {event.fullDescription}
                  </p>
                </div>

                {/* Rules */}
                {event.rules && event.rules.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]">
                      Rules &amp; Instructions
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

                {/* Evaluation Criteria */}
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

                {/* Status Note */}
                {event.statusNote && (
                  <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] p-4 text-xs sm:text-sm text-[#A8A8A8]">
                    {event.statusNote}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Sticky Bottom Sheet Footer */}
            <div className="px-5 sm:px-8 pt-4 sm:pt-5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-5 border-t border-[#2C2C2C] bg-[#161616] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              {canNavigate ? (
                <div className="flex sm:hidden items-center justify-between gap-2 pb-1">
                  <button
                    type="button"
                    disabled={!hasPrev}
                    onClick={() => hasPrev && onNavigateEvent?.(currentIndex - 1)}
                    className="min-h-[40px] px-3 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] inline-flex items-center gap-1 text-xs font-mono-tech text-[#F5F5F5] disabled:opacity-35"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <span className="font-mono-tech text-xs text-[#F5B800] tabular-nums">
                    {String(currentIndex + 1).padStart(2, '0')} /{' '}
                    {String(total).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    disabled={!hasNext}
                    onClick={() => hasNext && onNavigateEvent?.(currentIndex + 1)}
                    className="min-h-[40px] px-3 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] inline-flex items-center gap-1 text-xs font-mono-tech text-[#F5F5F5] disabled:opacity-35"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <p className="text-xs text-[#A8A8A8] text-center sm:text-left">
                  Spot registration will also be available at the venue.
                </p>
              )}

              {canNavigate && (
                <p className="hidden sm:block text-xs text-[#A8A8A8]">
                  Use ← / → keys or swipe to browse · Spot registration available at venue.
                </p>
              )}

              <div className="grid grid-cols-2 sm:flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#2C2C2C] text-xs font-semibold text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
                >
                  Close
                </button>
                {isRegistered ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewDashboard?.();
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-emerald-400/60 bg-transparent text-emerald-300 text-xs font-bold tracking-wider uppercase hover:bg-emerald-500/15 hover:border-emerald-300 transition-colors"
                  >
                    <span>View on Dashboard</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRegister(event);
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] transition-colors"
                  >
                    <span>{event.maxMembers === 1 ? 'Enroll Solo' : 'Enroll Team'}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
