import { motion, useReducedMotion } from 'motion/react';
import { ArrowUp } from 'lucide-react';
import { BRAND_ASSETS, SYMPOSIUM_CONFIG } from '../config/symposium';
import { EVENT_CATEGORIES } from '../data/events';
import { EventCategoryId, PageRoute } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute, category?: EventCategoryId) => void;
}

function SocialIcon({ id, label }: { id: string; label: string }) {
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    );
  }
  return <span className="text-[10px] leading-none">{label}</span>;
}

export function Footer({ onNavigate }: FooterProps) {
  const prefersReduced = useReducedMotion();
  const taglineWords = ['Innovate.', 'Compete.', 'Conquer.'];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="relative bg-[#0A0A0A] border-t border-[#2C2C2C] pt-14 pb-24 md:pt-16 md:pb-10 overflow-hidden">
      {/* Subtle animated golden top divider */}
      <motion.div
        aria-hidden="true"
        initial={prefersReduced ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#F5B800] to-transparent origin-center"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10">
          {/* Brand & Official Logos */}
          <div className="col-span-2 lg:col-span-5 space-y-5 sm:space-y-6">
            <div className="flex items-center gap-3.5">
              <img
                src={BRAND_ASSETS.pinnacleLogo}
                alt="Pinnacle 27"
                loading="lazy"
                className="h-11 sm:h-12 w-auto object-contain"
              />
              <div>
                <p className="font-tech text-lg sm:text-xl font-bold tracking-[0.12em] text-[#F5F5F5]">
                  PINNACLE<span className="text-[#F5B800]">&apos;27</span>
                </p>
                <p className="text-xs text-[#A8A8A8]">
                  {SYMPOSIUM_CONFIG.subtitle}
                </p>
              </div>
            </div>

            {/* Tagline words lighting up */}
            <div className="flex flex-wrap items-center gap-3 font-mono-tech text-xs sm:text-sm tracking-[0.18em] uppercase">
              {taglineWords.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={prefersReduced ? false : { color: '#A8A8A8', opacity: 0.5 }}
                  whileInView={{ color: '#F5B800', opacity: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.5, delay: idx * 0.15 }}
                >
                  {word}
                </motion.span>
              ))}
            </div>

            {/* Official College & IT Student Association Logos */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-5 pt-1">
              <img
                src={BRAND_ASSETS.collegeLogo}
                alt="Easwari Engineering College Autonomous"
                loading="lazy"
                className="h-9 sm:h-10 w-auto object-contain"
              />
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#F5F5F5] p-1 border border-[#2C2C2C] flex items-center justify-center shrink-0">
                <img
                  src={BRAND_ASSETS.associationLogo}
                  alt="Department of Information Technology Student Association"
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="col-span-1 lg:col-span-2 space-y-3 sm:space-y-4">
            <h3 className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#F5B800]">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              {(
                [
                  { id: 'home', label: 'Home' },
                  { id: 'about', label: 'About' },
                  { id: 'hackathon', label: 'Hackathon' },
                  { id: 'events', label: 'Events' },
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'contact', label: 'Contact' },
                ] as const
              ).map((item) => (
                <li key={item.id}>
                  <a
                    href={`#/${item.id === 'home' ? '' : item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(item.id);
                    }}
                    className="inline-flex items-center min-h-[36px] text-[#A8A8A8] hover:text-[#F5B800] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Event Categories */}
          <div className="col-span-1 lg:col-span-2 space-y-3 sm:space-y-4">
            <h3 className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#F5B800]">
              Categories
            </h3>
            <ul className="space-y-2 text-sm">
              {EVENT_CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('events', cat.id)}
                    className="inline-flex items-center min-h-[36px] text-[#A8A8A8] hover:text-[#F5B800] transition-colors text-left"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Socials */}
          <div className="col-span-2 lg:col-span-3 space-y-3 sm:space-y-4">
            <h3 className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[#F5B800]">
              Contact &amp; Updates
            </h3>
            <div className="space-y-1.5 text-xs sm:text-sm text-[#A8A8A8]">
              <p className="text-[#F5F5F5]">{SYMPOSIUM_CONFIG.contact.department}</p>
              <p>{SYMPOSIUM_CONFIG.contact.college}</p>
              <p>Coordinator: {SYMPOSIUM_CONFIG.contact.coordinator.name}</p>
            </div>
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs font-mono-tech">
              {SYMPOSIUM_CONFIG.socials.map((soc) =>
                soc.url ? (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={soc.label}
                    title={soc.label}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#2C2C2C] bg-[#161616] text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800]/60 transition-colors"
                  >
                    <SocialIcon id={soc.id} label={soc.label} />
                  </a>
                ) : (
                  <span key={soc.id} className="text-[#A8A8A8]/70">
                    {soc.label} ({soc.note})
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 sm:pt-8 border-t border-[#2C2C2C] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A8A8A8]">
          <div className="space-y-1">
            <p>© 2027 Pinnacle. All rights reserved.</p>
            <p>
              Department of Information Technology, Easwari Engineering College
              (Autonomous).
            </p>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2C2C2C] bg-[#161616] text-[#A8A8A8] hover:text-[#F5B800] hover:border-[#F5B800] transition-colors shrink-0"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
