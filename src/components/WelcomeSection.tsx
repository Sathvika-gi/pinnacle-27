import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { AnimatedText } from './AnimatedText';

function CountUpNumber({
  target,
  suffix = '',
  duration = 1000,
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    if (prefersReduced) {
      setDisplayValue(target);
      return;
    }

    let startTime = 0;
    let frameId = 0;

    const tick = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, prefersReduced, target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {displayValue}
      {suffix}
    </span>
  );
}

export function WelcomeSection() {
  const prefersReduced = useReducedMotion();

  const stats = [
    { value: 22, suffix: '', label: 'Events', note: 'Campus & online' },
    { value: 5, suffix: '', label: 'Categories', note: 'Tech to esports' },
    { value: 8, suffix: '-Hr', label: 'Hackathon', note: "Dev Arena '27" },
  ];

  return (
    <section
      id="welcome-section"
      className="relative py-16 sm:py-24 lg:py-28 border-t border-[#2C2C2C] bg-[#0A0A0A] bg-carbon-lines"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 lg:space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-start">
          {/* Editorial Heading Column */}
          <div className="lg:col-span-5">
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-3"
            >
              01. The Symposium
            </AnimatedText>
            <AnimatedText
              as="h2"
              delay={0.05}
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F5F5F5] leading-[1.08] text-balance"
            >
              WELCOME TO PINNACLE&apos;27
            </AnimatedText>
          </div>

          {/* Editorial Body Column */}
          <div className="lg:col-span-7">
            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-base sm:text-xl text-[#A8A8A8] leading-relaxed"
            >
              Pinnacle&apos;27 is the flagship symposium of the Department of Information
              Technology at Easwari Engineering College. It brings students together for
              a celebration of technology, talent and teamwork. Across 22 events in five
              categories, participants solve problems, build ideas, play on the field,
              perform on stage and compete online, all in one symposium.
            </motion.p>
          </div>
        </div>

        {/* Sculptural Full-Width Architectural Counter Strip (3 cols even on mobile 375px!) */}
        <div className="relative border-y border-[#2C2C2C] bg-[#0A0A0A]/90">
          <motion.div
            aria-hidden="true"
            initial={prefersReduced ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="h-[2px] bg-gradient-to-r from-[#F5B800] via-[#FFD54A] to-transparent origin-left"
          />

          <div className="grid grid-cols-3 divide-x divide-[#2C2C2C]">
            {stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{
                  duration: 0.5,
                  delay: idx * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="py-6 px-3 sm:py-10 sm:px-8 flex flex-col justify-between gap-2"
              >
                <div className="font-tech text-2xl sm:text-5xl lg:text-6xl font-extrabold text-[#F5B800] tracking-tight leading-none">
                  <CountUpNumber target={stat.value} suffix={stat.suffix} duration={1100} />
                </div>
                <div className="space-y-0.5">
                  <div className="font-display text-xs sm:text-lg font-bold text-[#F5F5F5] uppercase tracking-wider">
                    {stat.label}
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#A8A8A8] leading-snug">
                    {stat.note}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
