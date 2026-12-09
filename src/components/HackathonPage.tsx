import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ExternalLink, Terminal } from 'lucide-react';
import { SYMPOSIUM_CONFIG } from '../config/symposium';
import { CountdownTimer } from './CountdownTimer';
import { MagneticButton } from './MagneticButton';
import { SymposiumEvent } from '../types';

interface HackathonPageProps {
  onRegisterHackathon: (hackathonAsEvent: SymposiumEvent) => void;
}

export function HackathonPage({ onRegisterHackathon }: HackathonPageProps) {
  const prefersReduced = useReducedMotion();
  const h = SYMPOSIUM_CONFIG.hackathon;

  const isDeadlinePassed =
    h.registrationDeadlineIso !== null &&
    !Number.isNaN(new Date(h.registrationDeadlineIso).getTime()) &&
    Date.now() > new Date(h.registrationDeadlineIso).getTime();

  const isClosed = h.registrationClosed || isDeadlinePassed;

  const detailRows = [
    { label: 'Format', value: h.details.format },
    { label: 'Date', value: h.details.date },
    { label: 'Time', value: h.details.time },
    { label: 'Venue', value: h.details.venue },
    { label: 'Highlight', value: h.details.highlight },
    { label: 'Open for', value: h.details.openFor },
  ];

  const handleRegisterClick = () => {
    if (isClosed) return;
    if (h.registrationUrl) {
      window.open(h.registrationUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    onRegisterHackathon({
      id: 'dev-arena-27',
      name: h.name,
      subtitle: h.badge,
      category: 'technical',
      categoryLabel: '8-Hour Hackathon',
      shortDescription: h.tagline,
      fullDescription: h.description,
      teamSizeLabel: h.teamSizeLabel,
      minMembers: 1,
      maxMembers: 4,
      feeLabel: h.feeLabel,
      registrationUrl: h.registrationUrl,
    });
  };

  return (
    <div className="pt-20 pb-24 md:pt-28 md:pb-24 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-20">
        {/* Hero Header */}
        <section className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-12 lg:p-14 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-tech-grid opacity-45 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 w-72 h-72 sm:w-96 sm:h-96 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(245,184,0,0.22) 0%, transparent 70%)',
            }}
          />

          <div className="relative z-10 space-y-7 sm:space-y-8">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono-tech text-[11px] sm:text-xs tracking-[0.16em] uppercase text-[#F5B800]">
                <Terminal className="w-4 h-4 shrink-0" />
                <span>{h.badge}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#A8A8A8]">{h.organizer}</span>
              </div>

              <h1 className="font-tech text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-wide text-[#F5F5F5] text-balance">
                {h.name}
              </h1>

              <p className="font-mono-tech text-xs sm:text-base tracking-[0.14em] uppercase text-[#FFD54A]">
                {h.tagline}
              </p>
            </motion.div>

            {/* Live Countdown */}
            <CountdownTimer targetIsoDate={h.targetIsoDate} />

            {/* CTA */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
              {isClosed ? (
                <button
                  type="button"
                  disabled
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3.5 rounded-lg bg-[#2C2C2C] text-[#A8A8A8] font-bold text-sm tracking-widest uppercase cursor-not-allowed transition-colors duration-300"
                >
                  REGISTRATION CLOSED
                </button>
              ) : (
                <MagneticButton
                  variant="primary"
                  onClick={handleRegisterClick}
                  className="w-full sm:w-auto min-h-[48px] animate-cta-pulse"
                >
                  <span>Register Now</span>
                  {h.registrationUrl ? (
                    <ExternalLink className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  )}
                </MagneticButton>
              )}

              <p className="text-xs sm:text-sm text-[#A8A8A8] text-center sm:text-left">
                {isClosed
                  ? 'Registrations for this hackathon have closed.'
                  : "Don't miss this chance to showcase your skills!"}
              </p>
            </div>
          </div>
        </section>

        {/* About & Details Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Event Details Table first on mobile for quick scanning, right on desktop */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] overflow-hidden">
              <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#2C2C2C] flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#F5F5F5]">
                  Event details
                </h2>
                <span className="font-mono-tech text-[11px] sm:text-xs text-[#F5B800]">
                  DEV ARENA &apos;27 – 1.0
                </span>
              </div>
              <dl className="divide-y divide-[#2C2C2C]">
                {detailRows.map((row, idx) => (
                  <motion.div
                    key={row.label}
                    initial={prefersReduced ? false : { opacity: 0, x: 14 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="px-5 sm:px-6 py-3.5 sm:py-4 grid grid-cols-3 gap-3 hover:bg-[#0A0A0A]/50 transition-colors"
                  >
                    <dt className="font-mono-tech text-[11px] sm:text-xs uppercase tracking-wider text-[#A8A8A8]">
                      {row.label}
                    </dt>
                    <dd className="col-span-2 text-sm sm:text-base font-medium text-[#F5F5F5]">
                      {row.value}
                    </dd>
                  </motion.div>
                ))}
              </dl>
            </div>
          </div>

          {/* About & Why Join */}
          <div className="order-2 lg:order-1 lg:col-span-6 space-y-10 sm:space-y-12">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5 }}
              className="space-y-3 sm:space-y-4"
            >
              <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
                About the Hackathon
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F5F5]">
                Build it today, ship before the clock runs out.
              </h2>
              <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
                {h.description}
              </p>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="space-y-4"
            >
              <h3 className="font-display text-xl font-bold text-[#F5F5F5]">
                Why join
              </h3>
              <ul className="space-y-2 border-t border-[#2C2C2C] pt-3">
                {h.whyJoin.map((reason, idx) => (
                  <li
                    key={reason}
                    className="flex items-start gap-3.5 py-2.5 border-b border-[#2C2C2C]/60 text-sm sm:text-base text-[#F5F5F5]/90"
                  >
                    <span className="font-mono-tech text-xs text-[#F5B800] pt-1 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  );
}
