import { motion, useReducedMotion } from 'motion/react';
import { Swords, Cpu, Presentation, Sparkles, ArrowRight } from 'lucide-react';
import { AnimatedText } from './AnimatedText';
import { MagneticButton } from './MagneticButton';
import { SYMPOSIUM_CONFIG } from '../config/symposium';

interface WhyTakePartProps {
  onExploreEvents: () => void;
  onGoHackathon: () => void;
}

const REASONS = [
  {
    key: 'compete',
    title: 'COMPETE',
    description:
      'Test your skills against the best from other colleges, solo or with your team.',
    icon: Swords,
  },
  {
    key: 'learn',
    title: 'LEARN',
    description:
      'Every event rewards real technical thinking, creativity or quick decision-making.',
    icon: Cpu,
  },
  {
    key: 'showcase',
    title: 'SHOWCASE',
    description:
      'Present your ideas, prototypes and research papers before a panel.',
    icon: Presentation,
  },
  {
    key: 'celebrate',
    title: 'CELEBRATE',
    description:
      'Meet new people and enjoy a symposium built around fun as much as competition.',
    icon: Sparkles,
  },
];

const HIGHLIGHTS = [
  {
    key: 'certificates',
    title: 'Certificates & Merit',
    description:
      'Earn official certificates and win recognition for your skills.',
  },
  {
    key: 'prizes',
    title: 'Competitive Prizes',
    description:
      'Exciting prizes across technical and non-technical arenas.',
  },
  {
    key: 'network',
    title: 'Inter-Collegiate',
    description:
      'Network with talented peers across engineering institutions.',
  },
];

function HighlightArtwork({ kind }: { kind: string }) {
  if (kind === 'certificates') {
    return (
      <svg viewBox="0 0 140 120" className="w-28 h-24 sm:w-32 sm:h-28 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="certGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFE58F" />
            <stop offset="55%" stopColor="#F5B800" />
            <stop offset="100%" stopColor="#9E7300" />
          </linearGradient>
          <linearGradient id="certBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#262010" />
            <stop offset="100%" stopColor="#0E0D0A" />
          </linearGradient>
        </defs>
        {/* Back certificate */}
        <g transform="rotate(-14 68 58)">
          <rect x="26" y="18" width="84" height="58" rx="5" fill="#14120C" stroke="url(#certGold)" strokeWidth="1" opacity="0.55" />
        </g>
        {/* Front certificate */}
        <g transform="rotate(-6 68 58)">
          <rect x="20" y="24" width="88" height="60" rx="5" fill="url(#certBg)" stroke="url(#certGold)" strokeWidth="1.5" />
          <rect x="25" y="29" width="78" height="50" rx="3" fill="none" stroke="#F5B800" strokeWidth="0.6" opacity="0.45" />
          <text x="64" y="45" textAnchor="middle" fill="#FFD54A" fontSize="8" fontWeight="700" letterSpacing="1.6">
            CERTIFICATE
          </text>
          <line x1="34" y1="53" x2="76" y2="53" stroke="#A8A8A8" strokeWidth="1.2" opacity="0.5" />
          <line x1="34" y1="60" x2="70" y2="60" stroke="#A8A8A8" strokeWidth="1" opacity="0.35" />
          <line x1="34" y1="67" x2="60" y2="67" stroke="#A8A8A8" strokeWidth="1" opacity="0.35" />
          {/* Gold seal & ribbons */}
          <path d="M84 68 L80 86 L86 82 L90 87 L92 68 Z" fill="url(#certGold)" />
          <path d="M90 68 L94 87 L98 82 L103 86 L97 68 Z" fill="#C99200" />
          <circle cx="91" cy="64" r="9.5" fill="url(#certGold)" stroke="#FFF2B2" strokeWidth="0.8" />
          <circle cx="91" cy="64" r="6" fill="none" stroke="#7A5600" strokeWidth="0.8" />
        </g>
        {/* Sweeping bottom arc removed */}
      </svg>
    );
  }

  if (kind === 'prizes') {
    return (
      <svg viewBox="0 0 140 120" className="w-28 h-24 sm:w-32 sm:h-28 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="trophyGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="45%" stopColor="#F5B800" />
            <stop offset="100%" stopColor="#8F6500" />
          </linearGradient>
        </defs>
        {/* Orbital ring */}
        <ellipse cx="70" cy="56" rx="46" ry="14" transform="rotate(-14 70 56)" fill="none" stroke="#FFD54A" strokeWidth="1" opacity="0.55" />
        {/* Handles */}
        <path d="M46 28 C30 28 30 52 48 52" fill="none" stroke="url(#trophyGold)" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M94 28 C110 28 110 52 92 52" fill="none" stroke="url(#trophyGold)" strokeWidth="3.2" strokeLinecap="round" />
        {/* Cup */}
        <path d="M46 22 H94 L88 54 C86 64 78 70 70 70 C62 70 54 64 52 54 Z" fill="url(#trophyGold)" />
        <path d="M53 26 H62 L59 54 C58 60 61 64 64 66 C58 64 55 58 54 52 Z" fill="#FFF4C2" opacity="0.45" />
        {/* Stem & Base */}
        <rect x="65" y="70" width="10" height="14" fill="url(#trophyGold)" />
        <path d="M54 84 H86 L90 92 H50 Z" fill="url(#trophyGold)" />
        <rect x="46" y="92" width="48" height="7" rx="2" fill="#2A200B" stroke="#F5B800" strokeWidth="1" />
        {/* Sweeping bottom arc removed */}
      </svg>
    );
  }

  return (
    <img
      src="/assets/highlights/inter-collegiate.jpg"
      alt=""
      aria-hidden="true"
      loading="lazy"
      style={{
        maskImage: 'radial-gradient(circle at center, #000 50%, transparent 88%)',
        WebkitMaskImage: 'radial-gradient(circle at center, #000 50%, transparent 88%)',
      }}
      className="w-36 h-32 sm:w-40 sm:h-36 -ml-2 -mb-2 object-contain scale-[1.38] origin-center shrink-0 mix-blend-screen contrast-125 brightness-105 pointer-events-none select-none"
    />
  );
}

export function WhyTakePart({ onExploreEvents, onGoHackathon }: WhyTakePartProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="py-16 sm:py-24 lg:py-28 border-t border-[#2C2C2C] bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-20">
        {/* Heading */}
        <div className="max-w-3xl">
          <AnimatedText
            as="p"
            className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-2.5"
          >
            03. Why Join Us
          </AnimatedText>
          <AnimatedText
            as="h2"
            delay={0.05}
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F5F5F5] text-balance"
          >
            WHY BE PART OF PINNACLE&apos;27?
          </AnimatedText>
        </div>

        {/* Four Alternating Editorial Bands (Compact mobile-first stack, clean 12-col desktop) */}
        <div className="divide-y divide-[#2C2C2C] border-y border-[#2C2C2C]">
          {REASONS.map((reason, idx) => {
            const Icon = reason.icon;
            const fromLeft = idx % 2 === 0;
            return (
              <motion.div
                key={reason.key}
                initial={
                  prefersReduced
                    ? false
                    : { opacity: 0, x: fromLeft ? -20 : 20 }
                }
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group py-6 sm:py-9 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start md:items-center"
              >
                <div className="md:col-span-2 flex items-center gap-3.5">
                  <span className="font-mono-tech text-xs sm:text-sm text-[#A8A8A8] tabular-nums">
                    0{idx + 1}
                  </span>
                  <motion.div
                    initial={prefersReduced ? false : { rotate: -90, opacity: 0 }}
                    whileInView={{ rotate: 0, opacity: 1 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.08 + 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="w-11 h-11 rounded-xl bg-[#161616] border border-[#2C2C2C] group-hover:border-[#F5B800] flex items-center justify-center text-[#F5B800] transition-colors shrink-0"
                  >
                    <Icon className="w-5 h-5" />
                  </motion.div>
                  <h3 className="md:hidden font-tech text-lg font-bold tracking-[0.08em] text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors">
                    {reason.title}
                  </h3>
                </div>

                <div className="hidden md:block md:col-span-4">
                  <h3 className="font-tech text-xl sm:text-2xl font-bold tracking-[0.08em] text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors">
                    {reason.title}
                  </h3>
                </div>

                <div className="md:col-span-6">
                  <p className="text-sm sm:text-lg text-[#A8A8A8] leading-relaxed">
                    {reason.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* WHY PARTICIPATE Showcase */}
        <div className="space-y-8 sm:space-y-10">
          <div className="relative flex flex-col items-center justify-center py-4 sm:py-6 overflow-hidden">
            {/* Orbital gold ring behind heading */}
            <svg
              viewBox="0 0 640 140"
              aria-hidden="true"
              className="w-full max-w-2xl h-24 sm:h-28 pointer-events-none select-none opacity-80"
            >
              <defs>
                <linearGradient id="orbitGold" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#F5B800" stopOpacity="0.05" />
                  <stop offset="35%" stopColor="#FFD54A" stopOpacity="0.7" />
                  <stop offset="65%" stopColor="#F5B800" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#F5B800" stopOpacity="0.05" />
                </linearGradient>
              </defs>
              <ellipse
                cx="320"
                cy="70"
                rx="285"
                ry="46"
                transform="rotate(-4 320 70)"
                fill="none"
                stroke="url(#orbitGold)"
                strokeWidth="1.4"
              />
              <circle cx="96" cy="54" r="2.2" fill="#FFE58F" />
              <circle cx="534" cy="88" r="1.8" fill="#FFD54A" />
            </svg>

            <h3 className="font-display italic text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight uppercase text-center -mt-16 sm:-mt-20 relative z-10">
              <span className="text-[#F5F5F5]">WHY </span>
              <span className="bg-gradient-to-r from-[#FFD54A] via-[#F5B800] to-[#FF9F0A] bg-clip-text text-transparent">
                PARTICIPATE
              </span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {HIGHLIGHTS.map((item, idx) => (
              <motion.div
                key={item.key}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative rounded-2xl border border-[#F5B800]/35 bg-gradient-to-br from-[#18140B] via-[#121212] to-[#0D0D0D] p-5 sm:p-6 flex items-center gap-4 overflow-hidden hover:border-[#F5B800]/70 transition-all duration-300"
              >
                <div
                  aria-hidden="true"
                  className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full pointer-events-none opacity-60 group-hover:opacity-90 transition-opacity"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(245,184,0,0.22) 0%, transparent 70%)',
                  }}
                />

                <HighlightArtwork kind={item.key} />

                <div className="relative z-10 flex-1 space-y-1.5">
                  <h4 className="font-display text-lg sm:text-xl font-bold text-[#F5F5F5] leading-snug group-hover:text-[#FFD54A] transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#A8A8A8] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Hackathon Spotlight Callout */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-2xl border border-[#F5B800]/35 bg-[#161616] p-6 sm:p-10 lg:p-12 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 w-72 h-72 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(245,184,0,0.2) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
              <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                {SYMPOSIUM_CONFIG.hackathon.badge} · {SYMPOSIUM_CONFIG.hackathon.details.highlight}
              </p>
              <h3 className="font-tech text-xl sm:text-3xl font-bold text-[#F5F5F5] tracking-wide">
                {SYMPOSIUM_CONFIG.hackathon.name}
              </h3>
              <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed max-w-2xl">
                Pick your event, gather your team and register today — or step into our
                8-hour flagship hackathon to build a working solution before the clock runs out.
              </p>
            </div>
            <div className="lg:col-span-4 grid grid-cols-2 sm:flex sm:flex-wrap lg:justify-end gap-3">
              <MagneticButton
                variant="primary"
                onClick={onGoHackathon}
                className="w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm"
              >
                <span>Hackathon</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </MagneticButton>
              <MagneticButton
                variant="secondary"
                onClick={onExploreEvents}
                className="w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm"
              >
                <span>All 15 Events</span>
              </MagneticButton>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
