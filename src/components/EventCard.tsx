import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, FileText, Crown } from 'lucide-react';
import { SymposiumEvent } from '../types';

interface EventCardProps {
  event: SymposiumEvent;
  index: number;
  onViewDetails: (event: SymposiumEvent) => void;
  onRegister: (event: SymposiumEvent) => void;
}

export function EventCard({
  event,
  index,
  onViewDetails,
  onRegister,
}: EventCardProps) {
  const prefersReduced = useReducedMotion();
  const isTitle = event.category === 'title';

  return (
    <motion.article
      initial={prefersReduced ? false : { opacity: 0, scale: 0.97, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.04, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group relative rounded-2xl border p-5 sm:p-7 flex flex-col justify-between gap-5 transition-all duration-350 active:scale-[0.99] md:hover:-translate-y-1.5 ${
        isTitle
          ? 'border-[#F5B800]/75 bg-gradient-to-br from-[#161616] via-[#161616] to-[#1f1907] shadow-[0_18px_46px_-14px_rgba(245,184,0,0.35)] lg:p-10'
          : 'border-[#2C2C2C] bg-[#161616] hover:border-[#F5B800] hover:shadow-[0_14px_34px_-12px_rgba(245,184,0,0.35)]'
      }`}
    >
      {/* Top hairline accent */}
      <span
        aria-hidden="true"
        className={`absolute top-0 left-5 right-5 h-[2px] bg-gradient-to-r from-[#F5B800] via-[#FFD54A] to-[#F5B800] origin-left transition-transform duration-350 ${
          isTitle ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
        }`}
      />

      <div className="space-y-3">
        {/* Clean unboxed category + metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-mono-tech text-[#A8A8A8]">
          <span className="text-[#F5B800] uppercase tracking-wider">
            {event.categoryLabel}
            {event.subtitle ? ` · ${event.subtitle}` : ''}
          </span>
          {event.number && (
            <span className="tabular-nums text-[#A8A8A8]">
              #{String(event.number).padStart(2, '0')}
            </span>
          )}
          {isTitle && (
            <span className="inline-flex items-center gap-1.5 text-[#FFD54A]">
              <Crown className="w-3.5 h-3.5" />
              <span>Championship Event</span>
            </span>
          )}
        </div>

        <h3
          className={`font-display font-extrabold text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors ${
            isTitle ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-2xl'
          }`}
        >
          {event.name}
        </h3>

        <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
          {event.shortDescription}
        </p>

        {/* Formal Team Size + Fee Spec Box */}
        <div className="pt-1">
          <div className="rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] px-4 py-2.5 grid grid-cols-2 gap-3 text-xs font-mono-tech">
            <div className="space-y-0.5">
              <span className="block text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                Team Size
              </span>
              <span className="block text-[#F5F5F5] tabular-nums">{event.teamSizeLabel}</span>
            </div>
            <div className="space-y-0.5 border-l border-[#2C2C2C] pl-3">
              <span className="block text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                Entry Fee
              </span>
              <span className="block text-[#FFD54A] font-semibold tabular-nums">{event.feeLabel}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions: Equal 2-col thumb-friendly bar on mobile, clean row on desktop */}
      <div className="pt-4 border-t border-[#2C2C2C] grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onViewDetails(event)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl border border-[#2C2C2C] bg-[#0A0A0A] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] transition-colors whitespace-nowrap"
        >
          <FileText className="w-3.5 h-3.5 shrink-0" />
          <span>Event Brief</span>
        </button>

        <button
          type="button"
          onClick={() => onRegister(event)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-5 py-2.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] active:scale-[0.97] transition-all whitespace-nowrap sm:ml-auto"
        >
          <span>{event.maxMembers === 1 ? 'Enroll Solo' : 'Enroll Team'}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </motion.article>
  );
}
