import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Search } from 'lucide-react';
import { ALL_EVENTS, EVENT_CATEGORIES } from '../data/events';
import { EventCategoryId, SymposiumEvent } from '../types';
import { EventCard } from './EventCard';
import { EventDetailsModal } from './EventDetailsModal';

interface EventsPageProps {
  activeCategory: EventCategoryId;
  onSelectCategory: (category: EventCategoryId) => void;
  onRegisterEvent: (event: SymposiumEvent) => void;
  registeredEventIds?: Set<string>;
  onGoToDashboard?: () => void;
}

const REGISTRATION_STEPS = [
  'Open the Events menu and choose a category.',
  'Select the event and read its description, team size and fee.',
  'Click Enroll and complete that event’s form.',
  'Submit the form and pay the registration fee (payment method to be confirmed; spot registration also available at the venue).',
];

function CategoryBannerArt({ category }: { category: EventCategoryId }) {
  switch (category) {
    case 'technical':
      return (
        <svg
          viewBox="0 0 280 120"
          aria-hidden="true"
          className="hidden sm:block w-52 h-24 opacity-45 shrink-0 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="72" y="14" width="136" height="80" rx="6" />
            <rect x="79" y="21" width="122" height="66" rx="3" opacity="0.65" />
            <path d="M92 38 H134 M92 49 H168 M92 60 H150 M92 71 H120" opacity="0.6" />
            <path d="M172 64 L181 71 L172 78" opacity="0.75" />
            <path d="M64 94 H216 L222 103 Q223 106 218 106 H62 Q57 106 58 103 Z" />
            <line x1="124" y1="98" x2="156" y2="98" opacity="0.65" />
          </g>
          <g fill="#FFD54A">
            <circle cx="140" cy="17.5" r="1.4" />
            <circle cx="96" cy="30" r="1.8" opacity="0.8" />
            <circle cx="103" cy="30" r="1.8" opacity="0.55" />
          </g>
        </svg>
      );
    case 'fiesta':
      return (
        <svg
          viewBox="0 0 240 120"
          aria-hidden="true"
          className="hidden sm:block w-48 h-24 opacity-45 shrink-0 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="66" y="42" width="108" height="60" rx="5" />
            <line x1="66" y1="56" x2="174" y2="56" opacity="0.7" />
            <path d="M64 38 L170 22 L173 34 L67 50 Z" />
            <line x1="88" y1="34.5" x2="96" y2="45.5" opacity="0.7" />
            <line x1="116" y1="30" x2="124" y2="41" opacity="0.7" />
            <line x1="144" y1="26" x2="152" y2="37" opacity="0.7" />
            <polygon points="113,68 113,88 131,78" opacity="0.75" />
          </g>
          <g fill="#FFD54A">
            <path d="M44 46 L46.5 52 L52.5 54.5 L46.5 57 L44 63 L41.5 57 L35.5 54.5 L41.5 52 Z" opacity="0.85" />
            <path d="M196 34 L198 39 L203 41 L198 43 L196 48 L194 43 L189 41 L194 39 Z" opacity="0.75" />
            <circle cx="192" cy="84" r="2" opacity="0.65" />
          </g>
        </svg>
      );
    case 'title':
      return (
        <svg
          viewBox="0 0 240 120"
          aria-hidden="true"
          className="hidden sm:block w-48 h-24 opacity-60 shrink-0 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.5" fill="none">
            <path d="M75 88 L88 42 L112 64 L122 28 L132 64 L156 42 L169 88 Z" />
            <line x1="75" y1="98" x2="169" y2="98" strokeWidth="2" />
            <circle cx="122" cy="20" r="3.5" fill="#FFD54A" />
          </g>
        </svg>
      );
    case 'online':
      return (
        <svg
          viewBox="0 0 240 120"
          aria-hidden="true"
          className="hidden sm:block w-48 h-24 opacity-45 shrink-0 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none">
            <circle cx="155" cy="60" r="36" />
            <circle cx="155" cy="60" r="14" strokeDasharray="4 4" />
            <line x1="155" y1="14" x2="155" y2="38" />
            <line x1="155" y1="82" x2="155" y2="106" />
            <line x1="109" y1="60" x2="133" y2="60" />
            <line x1="177" y1="60" x2="201" y2="60" />
          </g>
        </svg>
      );
  }
}

export function EventsPage({
  activeCategory,
  onSelectCategory,
  onRegisterEvent,
  registeredEventIds,
  onGoToDashboard,
}: EventsPageProps) {
  const [selectedEvent, setSelectedEvent] = useState<SymposiumEvent | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const prefersReduced = useReducedMotion();

  const currentCat =
    EVENT_CATEGORIES.find((c) => c.id === activeCategory) ?? EVENT_CATEGORIES[0];

  const categoryEvents = ALL_EVENTS.filter((e) => e.category === activeCategory);
  const filteredEvents = searchQuery.trim()
    ? categoryEvents.filter(
        (e) =>
          e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          e.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (e.subtitle && e.subtitle.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : categoryEvents;

  const selectedIndex = selectedEvent
    ? filteredEvents.findIndex((e) => e.id === selectedEvent.id)
    : -1;

  return (
    <div className="pt-20 pb-24 md:pt-28 md:pb-24 bg-[#0A0A0A] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#F5B800]">
              Event Discovery · 15 Events Across 4 Categories
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F5F5]">
              PINNACLE&apos;27 Events
            </h1>
            <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
              Every event has its own registration form, so teams sign up only for the
              events they want to play. Click any event card to flip open its full brief.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#A8A8A8] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${currentCat.label}...`}
              aria-label="Search events in current category"
              className="w-full min-h-[44px] pl-11 pr-4 py-2.5 rounded-xl bg-[#161616] border border-[#2C2C2C] text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/70 focus:border-[#F5B800] focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="relative -mx-4 px-4 sm:mx-0 sm:px-0">
          <div
            role="tablist"
            aria-label="Event Categories"
            className="flex sm:flex-wrap items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
          >
            {EVENT_CATEGORIES.map((cat) => {
              const isActive = cat.id === activeCategory;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    setSearchQuery('');
                  }}
                  className={`relative min-h-[44px] px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 flex items-center gap-2 ${
                    isActive
                      ? 'text-[#0A0A0A]'
                      : 'text-[#A8A8A8] bg-[#161616] border border-[#2C2C2C] hover:text-[#F5F5F5] hover:border-[#F5B800]/50'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="eventsTabPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-[#F5B800]"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                  <span
                    className={`relative z-10 font-mono-tech text-xs tabular-nums ${
                      isActive ? 'text-[#0A0A0A]/80' : 'text-[#F5B800]'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Category Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-8"
          >
            {/* Category Overview Banner */}
            <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-8 flex items-center justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="flex items-center gap-2.5 text-xs font-mono-tech text-[#F5B800] uppercase tracking-[0.18em]">
                  <span>{currentCat.label} Category</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {currentCat.count} {currentCat.count === 1 ? 'Event' : 'Events'}
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[#F5F5F5]/90 leading-relaxed">
                  {currentCat.overview}
                </p>
              </div>
              <CategoryBannerArt category={activeCategory} />
            </div>

            {/* Events Card Grid (all categories) */}
            <div>
              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-10 text-center text-sm text-[#A8A8A8]">
                  No events matched &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div
                  className={`grid gap-4 sm:gap-6 ${
                    activeCategory === 'title'
                      ? 'grid-cols-1 max-w-4xl'
                      : activeCategory === 'technical'
                        ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                        : 'grid-cols-1 md:grid-cols-2'
                  }`}
                >
                  {filteredEvents.map((ev, idx) => (
                    <EventCard
                      key={ev.id}
                      event={ev}
                      index={idx}
                      isRegistered={registeredEventIds?.has(ev.id) ?? false}
                      onViewDetails={setSelectedEvent}
                      onRegister={onRegisterEvent}
                      onViewDashboard={onGoToDashboard}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Registration Process Strip */}
        <section className="pt-8 sm:pt-10 border-t border-[#2C2C2C] space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-[#F5F5F5]">
              How to Register
            </h2>
            <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#F5B800]">
              4 Quick Steps
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {REGISTRATION_STEPS.map((step, i) => (
              <div
                key={step}
                className="rounded-xl border border-[#2C2C2C] bg-[#161616] p-4 sm:p-5 space-y-2"
              >
                <span className="font-mono-tech text-xs text-[#F5B800] font-semibold">
                  STEP 0{i + 1}
                </span>
                <p className="text-xs sm:text-sm text-[#A8A8A8] leading-relaxed">
                  {step}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 3D Flip Event Details Modal */}
      <EventDetailsModal
        event={selectedEvent}
        isRegistered={selectedEvent ? registeredEventIds?.has(selectedEvent.id) ?? false : false}
        onClose={() => setSelectedEvent(null)}
        onRegister={onRegisterEvent}
        onViewDashboard={onGoToDashboard}
        events={filteredEvents}
        currentIndex={selectedIndex >= 0 ? selectedIndex : 0}
        onNavigateEvent={(nextIdx) => {
          const next = filteredEvents[nextIdx];
          if (next) setSelectedEvent(next);
        }}
      />
    </div>
  );
}
