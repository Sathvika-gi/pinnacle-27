import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Crown } from 'lucide-react';
import { SymposiumEvent } from '../types';

interface EventCardProps {
  event: SymposiumEvent;
  index: number;
  isRegistered?: boolean;
  onViewDetails: (event: SymposiumEvent) => void;
  onRegister: (event: SymposiumEvent) => void;
  onViewDashboard?: () => void;
}

export function EventCard({
  event,
  index,
  isRegistered = false,
  onViewDetails,
  onRegister,
  onViewDashboard,
}: EventCardProps) {
  const prefersReduced = useReducedMotion();
  const isTitle = event.category === 'title';
  const seq = String(event.number ?? index + 1).padStart(2, '0');

  return (
    <motion.article
      role="button"
      tabIndex={0}
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.035, 0.25),
        ease: [0.22, 1, 0.36, 1],
      }}
      onClick={() => onViewDetails(event)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onViewDetails(event);
        }
      }}
      className={`group relative cursor-pointer rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-300 md:hover:-translate-y-1 ${
        isRegistered
          ? 'border-emerald-500/45 bg-[#161616] hover:border-emerald-400/75 hover:bg-[#191919]'
          : isTitle
            ? 'border-[#F5B800]/75 bg-gradient-to-br from-[#161616] via-[#161616] to-[#1f1907] shadow-[0_18px_46px_-14px_rgba(245,184,0,0.3)] lg:p-9'
            : 'border-[#2C2C2C] bg-[#161616] hover:border-[#F5B800]/80 hover:bg-[#191919]'
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs font-mono-tech flex-wrap">
          <span className="text-[#F5B800] font-semibold tabular-nums">
            {seq}
            <span className="text-[#A8A8A8] font-normal">
              {' '}
              · {event.categoryLabel}
              {event.subtitle ? ` / ${event.subtitle}` : ''}
            </span>
          </span>
          <div className="flex items-center gap-2">
            {isRegistered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 uppercase tracking-wider text-[10px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                <span>Registered</span>
              </span>
            )}
            {isTitle && !isRegistered && (
              <span className="inline-flex items-center gap-1.5 text-[#FFD54A] uppercase tracking-wider text-[11px]">
                <Crown className="w-3.5 h-3.5" />
                <span>Flagship</span>
              </span>
            )}
          </div>
        </div>

        <h3
          className={`font-display font-extrabold tracking-tight text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors ${
            isTitle ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {event.name}
        </h3>

        <p className="text-sm text-[#A8A8A8] leading-relaxed">
          {event.shortDescription}
        </p>
      </div>

      <div className="pt-4 border-t border-[#2C2C2C] flex items-center justify-between gap-3">
        <div className="font-mono-tech text-xs tabular-nums space-y-0.5">
          <p className="text-[#F5F5F5]/90">{event.teamSizeLabel}</p>
          <p className="text-[#FFD54A] font-semibold">{event.feeLabel}</p>
        </div>

        {isRegistered ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewDashboard?.();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-400/60 bg-transparent text-emerald-300 text-xs font-bold tracking-wider uppercase hover:bg-emerald-500/15 hover:border-emerald-300 active:scale-[0.97] transition-all shrink-0"
          >
            <span>View on Dashboard</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRegister(event);
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] active:scale-[0.97] transition-all shrink-0"
          >
            <span>{event.maxMembers === 1 ? 'Enroll Solo' : 'Enroll Team'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </motion.article>
  );
}
