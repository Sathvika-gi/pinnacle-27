import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, FileText, MapPin } from 'lucide-react';
import { ALL_EVENTS, EVENT_CATEGORIES } from '../data/events';
import { EventCategoryId, SymposiumEvent } from '../types';
import { EventDetailsModal } from './EventDetailsModal';

interface SchedulePageProps {
  onRegisterEvent: (event: SymposiumEvent) => void;
}

const GENERAL_SESSIONS = [
  {
    slot: '08:30 — 09:30',
    phase: 'Reporting',
    title: 'Participant Reporting & Desk Check-In',
    venue: 'Main Auditorium Foyer, Easwari Engineering College',
    note: 'ID verification and team confirmation before opening ceremony.',
  },
  {
    slot: '09:30 — 10:15',
    phase: 'Opening',
    title: "PINNACLE'27 Inaugural Ceremony",
    venue: 'Main Auditorium · Department of Information Technology',
    note: 'Welcome address, symposium briefing, and round-one announcements.',
  },
  {
    slot: '10:30 — ONWARDS',
    phase: 'Tracks',
    title: 'Competition Rounds & Parallel Arenas',
    venue: 'Dept. of IT Labs, Main Auditorium & Online Rooms',
    note: 'All technical, fiesta, title, and online brackets commence.',
  },
];

function getDefaultVenue(ev: SymposiumEvent): string {
  if (ev.category === 'title') return 'Main Auditorium / Dept. of IT';
  if (ev.category === 'technical') return 'Dept. of IT Lab';
  if (ev.category === 'online') return 'Online Arena (Room ID via Email)';
  return 'Dept. of IT / Campus Arena';
}

export function SchedulePage({ onRegisterEvent }: SchedulePageProps) {
  const prefersReduced = useReducedMotion();
  const [selectedEvent, setSelectedEvent] = useState<SymposiumEvent | null>(null);
  const [filter, setFilter] = useState<'all' | EventCategoryId>('all');

  const orderedEvents = [
    ...ALL_EVENTS.filter((e) => e.category === 'title'),
    ...ALL_EVENTS.filter((e) => e.category !== 'title'),
  ];

  const visibleEvents =
    filter === 'all'
      ? orderedEvents
      : orderedEvents.filter((e) => e.category === filter);

  return (
    <div className="pt-20 pb-24 md:pt-28 md:pb-24 bg-[#0A0A0A] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14 sm:space-y-16">
        {/* Editorial Header */}
        <div className="border-b border-[#2C2C2C] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <p className="font-mono-tech text-xs tracking-[0.22em] uppercase text-[#F5B800]">
              Programme · 5 February 2027
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F5F5]">
              Symposium Schedule
            </h1>
          </div>
          <p className="text-sm text-[#A8A8A8] max-w-md leading-relaxed">
            Reporting windows, opening ceremony, and track-by-track session directory for
            PINNACLE&apos;27. Exact slot timings are finalized prior to event day.
          </p>
        </div>

        {/* Section 1: Chronological Morning & Day Flow (Timeline Rail) */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
              01 · Day Programme
            </h2>
            <span className="font-mono-tech text-xs text-[#A8A8A8]">IST (UTC+05:30)</span>
          </div>

          <div className="border-t border-[#2C2C2C] divide-y divide-[#2C2C2C]">
            {GENERAL_SESSIONS.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-start"
              >
                <div className="md:col-span-3 flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 bg-[#F5B800] shrink-0"
                  />
                  <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#F5F5F5] tabular-nums">
                    {item.slot}
                  </span>
                </div>

                <div className="md:col-span-2">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#A8A8A8]">
                    {item.phase}
                  </span>
                </div>

                <div className="md:col-span-7 space-y-1.5">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#F5F5F5]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#A8A8A8]">{item.note}</p>
                  <p className="inline-flex items-center gap-1.5 pt-1 text-xs font-mono-tech text-[#F5B800]/90">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.venue}</span>
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Section 2: Competition Directory (Architectural Hairline Grid) */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
              02 · Competition Sessions ({visibleEvents.length})
            </h2>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 text-xs font-mono-tech uppercase tracking-wider border transition-colors ${
                  filter === 'all'
                    ? 'border-[#F5B800] bg-[#F5B800] text-[#0A0A0A] font-bold'
                    : 'border-[#2C2C2C] bg-[#111111] text-[#A8A8A8] hover:text-[#F5F5F5]'
                }`}
              >
                All
              </button>
              {EVENT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`px-3 py-1.5 text-xs font-mono-tech uppercase tracking-wider border transition-colors ${
                    filter === cat.id
                      ? 'border-[#F5B800] bg-[#F5B800] text-[#0A0A0A] font-bold'
                      : 'border-[#2C2C2C] bg-[#111111] text-[#A8A8A8] hover:text-[#F5F5F5]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#2C2C2C] bg-[#111111]">
            {visibleEvents.map((ev, idx) => {
              const isTitle = ev.category === 'title';
              return (
                <motion.article
                  key={ev.id}
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.025, 0.25) }}
                  className={`group border-r border-b border-[#2C2C2C] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors hover:bg-[#161616] ${
                    isTitle
                      ? 'md:col-span-2 border-l-2 border-l-[#F5B800] bg-[#14120B]'
                      : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 text-[11px] font-mono-tech uppercase tracking-wider">
                      <span className="text-[#F5B800]">
                        {String(idx + 1).padStart(2, '0')} · {ev.categoryLabel}
                      </span>
                      <span className="text-[#A8A8A8]">5 Feb 2027 · TBA</span>
                    </div>

                    <h3
                      className={`font-display font-bold text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors ${
                        isTitle ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                      }`}
                    >
                      {ev.name}
                      {isTitle ? ' — Technical Flagship' : ''}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A8A8A8]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#F5B800]/80 shrink-0" />
                        <span>{getDefaultVenue(ev)}</span>
                      </span>
                      <span className="font-mono-tech text-[#F5F5F5]/80">
                        {ev.teamSizeLabel}
                      </span>
                      <span className="font-mono-tech text-[#FFD54A]">
                        {ev.feeLabel}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#2C2C2C]/80 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A8A8A8] hover:text-[#F5F5F5] transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#F5B800]" />
                      <span>Event Brief</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRegisterEvent(ev)}
                      className="inline-flex items-center gap-1 text-xs font-mono-tech font-bold uppercase tracking-wider text-[#F5B800] hover:text-[#FFD54A] transition-colors"
                    >
                      <span>{ev.maxMembers === 1 ? 'Enroll Solo' : 'Enroll Team'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      </div>

      <EventDetailsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onRegister={onRegisterEvent}
      />
    </div>
  );
}
