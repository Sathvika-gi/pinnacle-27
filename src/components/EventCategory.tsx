import { useRef, useState, MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { EVENT_CATEGORIES } from '../data/events';
import { EventCategoryId } from '../types';
import { AnimatedText } from './AnimatedText';

interface EventCategoryProps {
  onSelectCategory: (category: EventCategoryId) => void;
}

function CategoryVisual({ id }: { id: EventCategoryId }) {
  switch (id) {
    case 'technical':
      return (
        <svg
          viewBox="0 0 320 180"
          aria-hidden="true"
          className="absolute right-0 bottom-0 w-56 sm:w-72 h-36 sm:h-44 opacity-35 group-hover:opacity-70 transition-opacity duration-350 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Laptop screen lid & inner bezel */}
            <rect x="130" y="36" width="150" height="88" rx="6" />
            <rect x="138" y="44" width="134" height="72" rx="3" opacity="0.65" />
            {/* Minimal code lines on screen */}
            <path d="M152 63 H198 M152 75 H236 M152 87 H216 M152 99 H184" opacity="0.6" />
            <path d="M240 92 L250 99 L240 106" opacity="0.75" />
            {/* Slim laptop base */}
            <path d="M120 124 H290 L297 134 Q298 138 292 138 H118 Q112 138 113 134 Z" />
            <line x1="186" y1="129" x2="224" y2="129" opacity="0.65" />
          </g>
          <g fill="#FFD54A">
            <circle cx="205" cy="40" r="1.5" />
            <circle cx="156" cy="54" r="2" opacity="0.8" />
            <circle cx="164" cy="54" r="2" opacity="0.55" />
          </g>
        </svg>
      );

    case 'playground':
      return (
        <svg
          viewBox="0 0 260 180"
          aria-hidden="true"
          className="absolute right-0 bottom-0 w-52 sm:w-60 h-36 sm:h-44 opacity-35 group-hover:opacity-70 transition-opacity duration-350 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none">
            <circle cx="205" cy="120" r="56" strokeDasharray="6 6" />
            <circle cx="205" cy="120" r="28" />
            <path d="M20 165 Q 115 65 250 38" strokeWidth="1.8" />
            <path d="M55 170 Q 135 90 250 66" opacity="0.65" />
            <line x1="149" y1="120" x2="260" y2="120" />
          </g>
        </svg>
      );

    case 'fiesta':
      return (
        <svg
          viewBox="0 0 260 180"
          aria-hidden="true"
          className="absolute right-0 bottom-0 w-52 sm:w-60 h-36 sm:h-44 opacity-35 group-hover:opacity-70 transition-opacity duration-350 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.25" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Clapperboard slate */}
            <rect x="108" y="72" width="116" height="66" rx="5" />
            <line x1="108" y1="88" x2="224" y2="88" opacity="0.7" />
            {/* Angled clapper arm */}
            <path d="M106 67 L220 48 L223 61 L109 80 Z" />
            <line x1="132" y1="63" x2="140" y2="75" opacity="0.7" />
            <line x1="162" y1="58" x2="170" y2="70" opacity="0.7" />
            <line x1="192" y1="53" x2="200" y2="65" opacity="0.7" />
            {/* Play symbol inside slate */}
            <polygon points="158,101 158,123 178,112" opacity="0.75" />
          </g>
          <g fill="#FFD54A">
            <path d="M84 78 L86.5 84 L92.5 86.5 L86.5 89 L84 95 L81.5 89 L75.5 86.5 L81.5 84 Z" opacity="0.85" />
            <path d="M236 62 L238 67 L243 69 L238 71 L236 76 L234 71 L229 69 L234 67 Z" opacity="0.75" />
            <circle cx="238" cy="118" r="2.2" opacity="0.65" />
          </g>
        </svg>
      );

    case 'online':
      return (
        <svg
          viewBox="0 0 260 180"
          aria-hidden="true"
          className="absolute right-0 bottom-0 w-52 sm:w-60 h-36 sm:h-44 opacity-35 group-hover:opacity-70 transition-opacity duration-350 pointer-events-none"
        >
          <g stroke="#F5B800" strokeWidth="1.2" fill="none">
            <circle cx="195" cy="105" r="46" />
            <circle cx="195" cy="105" r="20" strokeDasharray="4 4" />
            <line x1="195" y1="45" x2="195" y2="75" />
            <line x1="195" y1="135" x2="195" y2="165" />
            <line x1="135" y1="105" x2="165" y2="105" />
            <line x1="225" y1="105" x2="255" y2="105" />
            <path d="M148 64 L136 64 L136 76" />
            <path d="M242 64 L254 64 L254 76" />
            <path d="M148 146 L136 146 L136 134" />
            <path d="M242 146 L254 146 L254 134" />
          </g>
        </svg>
      );

    case 'title':
      return (
        <svg
          viewBox="0 0 360 180"
          aria-hidden="true"
          className="absolute right-0 sm:right-4 bottom-0 w-64 sm:w-80 h-36 sm:h-44 opacity-40 group-hover:opacity-75 transition-opacity duration-350 pointer-events-none"
        >
          <defs>
            <radialGradient id="titleSpotlight" cx="50%" cy="20%" r="75%">
              <stop offset="0%" stopColor="#FFD54A" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#F5B800" stopOpacity="0" />
            </radialGradient>
          </defs>
          <polygon points="180,10 60,180 300,180" fill="url(#titleSpotlight)" />
          <g stroke="#F5B800" strokeWidth="1.5" fill="none">
            <path d="M125 125 L140 72 L168 98 L180 58 L192 98 L220 72 L235 125 Z" />
            <line x1="125" y1="138" x2="235" y2="138" strokeWidth="2.2" />
            <circle cx="180" cy="48" r="4" fill="#FFD54A" />
          </g>
        </svg>
      );
  }
}

function CategoryTile({
  id,
  label,
  count,
  summary,
  spanClass,
  index,
  isTitleEvent,
  onSelect,
}: {
  id: EventCategoryId;
  label: string;
  count: number;
  summary: string;
  spanClass: string;
  index: number;
  isTitleEvent?: boolean;
  onSelect: (id: EventCategoryId) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 5, ry: nx * 5 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(id)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={prefersReduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.5,
        delay: index * 0.07,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{
        transform: prefersReduced
          ? undefined
          : `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className={`${spanClass} w-[84vw] max-w-[330px] md:w-auto md:max-w-none shrink-0 snap-center group relative text-left rounded-2xl border p-6 sm:p-8 overflow-hidden transition-all duration-350 active:scale-[0.985] md:hover:-translate-y-1.5 ${
        isTitleEvent
          ? 'border-[#F5B800]/60 bg-gradient-to-br from-[#161616] via-[#161616] to-[#1f1907] shadow-[0_14px_40px_-12px_rgba(245,184,0,0.3)]'
          : 'border-[#2C2C2C] bg-[#161616] hover:border-[#F5B800] hover:shadow-[0_16px_38px_-12px_rgba(245,184,0,0.35)]'
      }`}
    >
      {/* Top accent bar */}
      <span
        aria-hidden="true"
        className={`absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#F5B800] via-[#FFD54A] to-[#F5B800] origin-left transition-transform duration-350 ${
          isTitleEvent ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
        }`}
      />

      {/* Category-specific vector artwork */}
      <CategoryVisual id={id} />

      <div className="relative z-10 flex flex-col justify-between h-full min-h-[215px] sm:min-h-[225px]">
        <div className="space-y-3">
          {/* Clean unboxed metadata */}
          <div className="flex items-center gap-2.5 font-mono-tech text-xs tracking-wider uppercase text-[#A8A8A8]">
            <span className="text-[#F5B800]">0{index + 1}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {count} {count === 1 ? 'Event' : 'Events'}
            </span>
            {isTitleEvent && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FFD54A]">Flagship Crown</span>
              </>
            )}
          </div>

          <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F5F5F5] group-hover:text-[#F5B800] transition-colors">
            {label}
          </h3>

          <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed max-w-xl">
            {summary}
          </p>
        </div>

        <div className="pt-6 flex items-center gap-2 text-sm font-semibold text-[#F5B800] min-h-[44px]">
          <span>Explore {label}</span>
          <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </motion.button>
  );
}

export function EventCategory({ onSelectCategory }: EventCategoryProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const technical = EVENT_CATEGORIES.find((c) => c.id === 'technical')!;
  const playground = EVENT_CATEGORIES.find((c) => c.id === 'playground')!;
  const fiesta = EVENT_CATEGORIES.find((c) => c.id === 'fiesta')!;
  const online = EVENT_CATEGORIES.find((c) => c.id === 'online')!;
  const titleEvent = EVENT_CATEGORIES.find((c) => c.id === 'title')!;

  const layoutItems = [
    { item: technical, span: 'md:col-span-7', isTitle: false },
    { item: playground, span: 'md:col-span-5', isTitle: false },
    { item: fiesta, span: 'md:col-span-6', isTitle: false },
    { item: online, span: 'md:col-span-6', isTitle: false },
    { item: titleEvent, span: 'md:col-span-12', isTitle: true },
  ];

  return (
    <section className="py-16 sm:py-24 lg:py-28 border-t border-[#2C2C2C] bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-12">
          <div>
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-2.5"
            >
              02. Event Architecture
            </AnimatedText>
            <AnimatedText
              as="h2"
              delay={0.05}
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F5F5F5] text-balance"
            >
              FIVE CATEGORIES. ONE SYMPOSIUM.
            </AnimatedText>
          </div>

          <div className="space-y-2 max-w-md">
            <p className="text-sm sm:text-base text-[#A8A8A8]">
              Select any category to browse event formats, team requirements, and registration details.
            </p>
            <p className="md:hidden font-mono-tech text-[11px] text-[#F5B800]">
              Swipe across categories or tap a quick jump below
            </p>
          </div>
        </div>

        {/* Mobile Quick-Jump Bar */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 -mx-4 px-4">
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#2C2C2C] bg-[#161616] text-xs font-semibold text-[#F5F5F5] hover:border-[#F5B800] hover:text-[#F5B800] whitespace-nowrap shrink-0 active:scale-95 transition-all"
            >
              {cat.label} · {cat.count}
            </button>
          ))}
        </div>

        {/* Mobile: Swipeable Snap Deck | Desktop: Asymmetric 12-Col Bento */}
        <div
          ref={scrollerRef}
          className="flex md:grid md:grid-cols-12 gap-4 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0"
        >
          {layoutItems.map(({ item, span, isTitle }, idx) => (
            <CategoryTile
              key={item.id}
              id={item.id}
              label={item.label}
              count={item.count}
              summary={item.summary}
              spanClass={span}
              index={idx}
              isTitleEvent={isTitle}
              onSelect={onSelectCategory}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
