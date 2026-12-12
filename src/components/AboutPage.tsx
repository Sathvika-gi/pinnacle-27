import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, User } from 'lucide-react';
import { BRAND_ASSETS } from '../config/symposium';
import { AnimatedText } from './AnimatedText';
import { MagneticButton } from './MagneticButton';

interface AboutPageProps {
  onExploreEvents: () => void;
}

export function AboutPage({ onExploreEvents }: AboutPageProps) {
  const prefersReduced = useReducedMotion();

  const pillars = [
    {
      word: 'INNOVATE',
      text: 'Bring fresh ideas, prototypes and research to a panel that values originality.',
    },
    {
      word: 'COMPETE',
      text: 'Face talented peers in contests judged on accuracy, creativity, teamwork and speed.',
    },
    {
      word: 'CONQUER',
      text: 'Take on the unexpected, finish the challenge and earn your place on the podium.',
    },
  ];

  const hod = {
    role: 'Head of the Department',
    name: 'Dr. / Prof. Name (To be updated)',
    designation: 'Professor & Head, Department of Information Technology',
    about:
      'Add a short note about the Head of the Department, their vision for the Department of Information Technology, and their message for Pinnacle’27 participants.',
    photoUrl: null as string | null,
  };

  const clubCoordinators = [
    {
      role: 'Club Coordinator 01',
      name: 'Coordinator Name (To be updated)',
      designation: 'IT Student Association · Club Coordinator',
      about:
        'Add a short bio about the coordinator, their role in organizing Pinnacle’27, and their contributions to the IT Student Association.',
      photoUrl: null as string | null,
    },
    {
      role: 'Club Coordinator 02',
      name: 'Coordinator Name (To be updated)',
      designation: 'IT Student Association · Club Coordinator',
      about:
        'Add a short bio about the coordinator, their role in organizing Pinnacle’27, and their contributions to the IT Student Association.',
      photoUrl: null as string | null,
    },
  ];

  const expectStats = [
    {
      value: '22',
      label: 'Events across Technical, Playground, Fiesta, Title Event and Online',
    },
    {
      value: '8-Hr',
      label: 'A separate 8-hour hackathon for developers and innovators',
    },
    {
      value: '1 to 8',
      label: 'Solo, pair and team events, with team sizes from 1 to 8',
    },
    {
      value: '₹50+',
      label: 'Affordable registration, from ₹50 per person up to ₹400 per team',
    },
  ];

  return (
    <div className="pt-20 pb-24 md:pt-28 md:pb-24 bg-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-24">
        {/* Hero / About Pinnacle'27 Asymmetric Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <motion.div
            initial={
              prefersReduced
                ? false
                : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }
            }
            animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="order-1 lg:order-2 lg:col-span-5"
          >
            <div className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-7 sm:p-10 flex flex-col items-center text-center gap-5 overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-tech-grid opacity-40 pointer-events-none"
              />
              <img
                src={BRAND_ASSETS.pinnacleLogo}
                alt="Pinnacle 27"
                className="relative z-10 w-28 sm:w-44 h-auto object-contain drop-shadow-[0_0_24px_rgba(245,184,0,0.3)]"
              />
              <div className="relative z-10 pt-4 border-t border-[#2C2C2C] w-full">
                <p className="font-tech text-xs sm:text-sm tracking-[0.2em] text-[#F5B800]">
                  INNOVATE · COMPETE · CONQUER
                </p>
                <p className="text-xs text-[#A8A8A8] mt-1">
                  International Level Technical Symposium
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="order-2 lg:order-1 lg:col-span-7 space-y-5"
          >
            <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
              About the Symposium
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#F5F5F5] leading-[1.06] text-balance">
              About <span className="text-gold-gradient">Pinnacle&apos;27</span>
            </h1>
            <p className="text-sm sm:text-lg text-[#A8A8A8] leading-relaxed">
              Pinnacle&apos;27 is the International Level Technical Symposium organised by
              the Department of Information Technology, Easwari Engineering College
              (Autonomous). It is built for students who want to turn classroom learning
              into real challenges: writing code against the clock, designing interfaces,
              cracking ciphers, pitching ideas and competing as a team. Alongside the
              technical contests, the symposium also has sports, entertainment and online
              events, so every participant finds something that fits their strengths.
            </p>
            <div className="pt-2">
              <MagneticButton
                variant="primary"
                onClick={onExploreEvents}
                className="w-full sm:w-auto min-h-[48px]"
              >
                <span>Explore 22 Events</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </MagneticButton>
            </div>
          </motion.div>
        </section>

        {/* Innovate. Compete. Conquer. */}
        <section className="space-y-8 sm:space-y-10">
          <div className="max-w-2xl">
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-2"
            >
              The Plan
            </AnimatedText>
            <AnimatedText
              as="h2"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#F5F5F5]"
            >
              Innovate. Compete. Conquer.
            </AnimatedText>
            <p className="mt-2.5 text-sm sm:text-base text-[#A8A8A8]">
              The symposium&apos;s tagline is also its plan for the event.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {pillars.map((pillar, idx) => (
              <motion.div
                key={pillar.word}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.09, ease: [0.22, 1, 0.36, 1] }}
                className="group rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-7 space-y-3.5 hover:border-[#F5B800] transition-colors"
              >
                <span className="font-mono-tech text-xs text-[#A8A8A8]">0{idx + 1}</span>
                <h3 className="font-tech text-xl sm:text-2xl font-bold tracking-[0.08em] text-[#F5F5F5] inline-block relative">
                  {pillar.word}
                  <motion.span
                    initial={prefersReduced ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.6, delay: idx * 0.14 + 0.15, ease: [0.22, 1, 0.36, 1] }}
                    className="block h-[2px] bg-[#F5B800] origin-left mt-2"
                  />
                </h3>
                <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
                  {pillar.text}
                </p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Department of IT & Easwari Engineering College Blocks */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          {/* Department of IT */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-10 flex flex-col justify-between gap-6 sm:gap-8 overflow-hidden"
          >
            <motion.div
              initial={prefersReduced ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 left-0 right-0 h-[2px] bg-[#F5B800] origin-left"
            />
            <div className="space-y-3 sm:space-y-4">
              <p className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                Host Department
              </p>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-[#F5F5F5]">
                The Department of Information Technology
              </h2>
              <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
                The Department of Information Technology at Easwari Engineering College
                prepares students for careers in software, data and emerging
                technologies. Pinnacle is its yearly platform where students apply what
                they learn, lead events, manage teams and welcome participants from other
                institutions.
              </p>
            </div>

            <div className="pt-5 border-t border-[#2C2C2C] flex items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#F5F5F5] p-1.5 shrink-0 flex items-center justify-center border border-[#F5B800]/50">
                <img
                  src={BRAND_ASSETS.associationLogo}
                  alt="Department of Information Technology Student Association"
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#F5F5F5]">
                  IT Student Association
                </p>
                <p className="text-xs text-[#A8A8A8] mt-1">
                  Established 2000 · Department of Information Technology
                </p>
              </div>
            </div>
          </motion.div>

          {/* Easwari Engineering College */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-10 flex flex-col justify-between gap-6 sm:gap-8 overflow-hidden"
          >
            <motion.div
              initial={prefersReduced ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 left-0 right-0 h-[2px] bg-[#FFD54A] origin-left"
            />
            <div className="space-y-3 sm:space-y-4">
              <p className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                Host Institution
              </p>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-[#F5F5F5]">
                Easwari Engineering College
              </h2>
              <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
                Easwari Engineering College is an autonomous institution in Chennai. Its
                campus hosts Pinnacle&apos;27, giving visitors a welcoming venue for both
                indoor technical events and outdoor sports.
              </p>
            </div>

            <div className="pt-5 border-t border-[#2C2C2C] flex items-center">
              <img
                src={BRAND_ASSETS.collegeLogo}
                alt="Easwari Engineering College Autonomous Ramapuram Chennai"
                loading="lazy"
                className="h-11 sm:h-14 w-auto object-contain"
              />
            </div>
          </motion.div>
        </section>

        {/* HOD & Club Coordinators */}
        <section className="border-t border-[#2C2C2C] pt-12 sm:pt-16 space-y-8 sm:space-y-10">
          <div>
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-2"
            >
              Leadership &amp; Coordination
            </AnimatedText>
            <AnimatedText
              as="h2"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#F5F5F5]"
            >
              HOD &amp; Club Coordinators
            </AnimatedText>
          </div>

          {/* HOD (1 Photo) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-10 overflow-hidden"
          >
            <motion.div
              initial={prefersReduced ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-0 left-0 right-0 h-[2px] bg-[#F5B800] origin-left"
            />
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-8">
              <div className="w-32 h-36 sm:w-40 sm:h-44 rounded-xl border border-dashed border-[#F5B800]/50 bg-[#0A0A0A] shrink-0 overflow-hidden flex flex-col items-center justify-center gap-2 text-[#A8A8A8]">
                {hod.photoUrl ? (
                  <img
                    src={hod.photoUrl}
                    alt={hod.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <User className="w-8 h-8 text-[#F5B800]/70" />
                    <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                      HOD Photo
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-2.5">
                <p className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#F5B800]">
                  {hod.role}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F5]">
                  {hod.name}
                </h3>
                <p className="text-xs font-mono-tech text-[#A8A8A8]">
                  {hod.designation}
                </p>
                <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed pt-1">
                  {hod.about}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Club Coordinators (2 Photos) */}
          <div className="space-y-4">
            <p className="font-mono-tech text-xs tracking-[0.18em] uppercase text-[#F5B800]">
              Club Coordinators
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {clubCoordinators.map((coord, idx) => (
                <motion.div
                  key={coord.role}
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.5,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative rounded-2xl border border-[#2C2C2C] bg-[#161616] p-6 sm:p-8 overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-6">
                    <div className="w-28 h-32 sm:w-32 sm:h-36 rounded-xl border border-dashed border-[#F5B800]/45 bg-[#0A0A0A] shrink-0 overflow-hidden flex flex-col items-center justify-center gap-2 text-[#A8A8A8]">
                      {coord.photoUrl ? (
                        <img
                          src={coord.photoUrl}
                          alt={coord.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <>
                          <User className="w-7 h-7 text-[#F5B800]/70" />
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A8A8]">
                            Photo {idx + 1}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="space-y-2">
                      <p className="font-mono-tech text-xs tracking-[0.16em] uppercase text-[#F5B800]">
                        {coord.role}
                      </p>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#F5F5F5]">
                        {coord.name}
                      </h3>
                      <p className="text-xs font-mono-tech text-[#A8A8A8]">
                        {coord.designation}
                      </p>
                      <p className="text-sm text-[#A8A8A8] leading-relaxed pt-1">
                        {coord.about}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* What to Expect (2-col on mobile, 4-col on desktop) */}
        <section className="border-t border-[#2C2C2C] pt-12 sm:pt-16 space-y-8 sm:space-y-10">
          <div>
            <AnimatedText
              as="p"
              className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800] mb-2"
            >
              At a Glance
            </AnimatedText>
            <AnimatedText
              as="h2"
              className="font-display text-2xl sm:text-4xl font-extrabold text-[#F5F5F5]"
            >
              What to expect
            </AnimatedText>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {expectStats.map((item, idx) => (
              <motion.div
                key={item.value}
                initial={prefersReduced ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.07 }}
                className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-4 sm:p-6 space-y-2 sm:space-y-3"
              >
                <div className="font-tech text-xl sm:text-3xl font-bold text-[#F5B800] tabular-nums">
                  {item.value}
                </div>
                <p className="text-xs sm:text-sm text-[#A8A8A8] leading-relaxed">
                  {item.label}
                </p>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
