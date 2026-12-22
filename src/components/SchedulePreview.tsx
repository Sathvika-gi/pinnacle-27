import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { AnimatedText } from './AnimatedText';

interface SchedulePreviewProps {
  onViewFullSchedule: () => void;
}

const PREVIEW_ITEMS = [
  {
    time: '08:30 AM – 09:30 AM',
    title: 'Registration Desk & Check-In',
    venue: 'Main Auditorium Foyer • Easwari Engineering College',
    isTimed: true,
  },
  {
    time: '5 Feb 2027 (TBA)',
    title: "MR/MS PINNACLE'27 – (TECHNICAL)",
    venue: 'Main Auditorium / Dept. of IT',
    isTimed: false,
  },
  {
    time: '5 Feb 2027 (TBA)',
    title: 'PROMPTVERSE',
    venue: 'Dept. of IT Lab',
    isTimed: false,
  },
  {
    time: '5 Feb 2027 (TBA)',
    title: 'PIXELCRAFT',
    venue: 'Dept. of IT Lab',
    isTimed: false,
  },
];

export function SchedulePreview({ onViewFullSchedule }: SchedulePreviewProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section className="py-14 sm:py-20 border-t border-[#2C2C2C] bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.22em] uppercase text-[#F5B800] mb-2"
            >
              5 February 2027
            </AnimatedText>
            <AnimatedText
              as="h2"
              delay={0.05}
              className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#F5F5F5]"
            >
              Schedule Preview
            </AnimatedText>
          </div>

          <button
            type="button"
            onClick={onViewFullSchedule}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F5B800] hover:text-[#FFD54A] transition-colors self-start sm:self-auto"
          >
            <span>Full Schedule</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {PREVIEW_ITEMS.map((item, idx) => {
            const Icon = item.isTimed ? Clock : Calendar;
            return (
              <motion.div
                key={item.title}
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-6 flex items-start gap-4 hover:border-[#F5B800]/60 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0A0A0A] border border-[#F5B800]/30 flex items-center justify-center text-[#F5B800] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1 min-w-0">
                  <p className="font-mono-tech text-xs text-[#F5B800] tracking-wide">
                    {item.time}
                  </p>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#F5F5F5]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A8A8A8]">{item.venue}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
