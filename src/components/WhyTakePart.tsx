import { motion, useReducedMotion } from 'motion/react';
import { Swords, Cpu, Presentation, Sparkles, ArrowRight, Award, Trophy, Users } from 'lucide-react';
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
      'Official participation and winner recognition from Easwari Engineering College.',
    icon: Award,
  },
  {
    key: 'prizes',
    title: 'Competitive Prizes',
    description:
      'Exciting prizes across technical and non-technical arenas.',
    icon: Trophy,
  },
  {
    key: 'network',
    title: 'Inter-Collegiate',
    description:
      'Network with talented peers across engineering and technology institutions.',
    icon: Users,
  },
];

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

        {/* Symposium Highlights */}
        <div className="space-y-8 sm:space-y-10">
          <div className="text-center space-y-2">
            <p className="font-mono-tech text-xs tracking-[0.22em] uppercase text-[#F5B800]">
              Why Participate
            </p>
            <h3 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F5F5F5]">
              Symposium Highlights
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {HIGHLIGHTS.map((item, idx) => {
              const Icon = item.icon;
              return (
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
                  className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-7 space-y-3 hover:border-[#F5B800]/60 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] flex items-center justify-center text-[#F5B800]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="font-display text-lg font-bold text-[#F5F5F5]">
                    {item.title}
                  </h4>
                  <p className="text-sm text-[#A8A8A8] leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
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
