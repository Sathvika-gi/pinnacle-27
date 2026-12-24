import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ChevronDown, LayoutDashboard, LogIn } from 'lucide-react';
import { BRAND_ASSETS, SYMPOSIUM_CONFIG } from '../config/symposium';
import { MagneticButton } from './MagneticButton';
import { IntroStage } from './IntroLoader';
import { PageRoute, EventCategoryId } from '../types';

interface HeroProps {
  ready: boolean;
  introStage: IntroStage;
  isAuthenticated: boolean;
  onExploreEvents: () => void;
  onQuickRegister: () => void;
  onLoginClick: () => void;
  onGoToDashboard: () => void;
  onNavigate: (route: PageRoute, category?: EventCategoryId) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

export function Hero({
  ready,
  introStage,
  isAuthenticated,
  onExploreEvents,
  onQuickRegister,
  onLoginClick,
  onGoToDashboard,
}: HeroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });
  const prefersReduced = useReducedMotion();
  const introHandledRef = useRef(introStage !== 'done');
  if (introStage !== 'done') {
    introHandledRef.current = true;
  }
  const skipMotionInitial = Boolean(prefersReduced || introHandledRef.current);
  const isIntroBlank = introStage === 'intro' || introStage === 'impact';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const setup = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = width < 768 ? 20 : 48;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.7 + 0.8,
        alpha: Math.random() * 0.5 + 0.25,
      }));
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const px = pointerRef.current.x * width;
      const py = pointerRef.current.y * height;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;

          if (pointerRef.current.active) {
            const dx = px - p.x;
            const dy = py - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 180 && dist > 1) {
              p.x += (dx / dist) * 0.2;
              p.y += (dy / dist) * 0.2;
            }
          }

          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 184, 0, ${p.alpha})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            const lineAlpha = (1 - dist / 130) * 0.18;
            ctx.strokeStyle = `rgba(245, 184, 0, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      if (!prefersReduced) {
        animId = requestAnimationFrame(drawFrame);
      }
    };

    setup();
    drawFrame();

    window.addEventListener('resize', setup);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', setup);
    };
  }, [prefersReduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || !heroRef.current) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerRef.current = { x: nx, y: ny, active: true };
    setTilt({
      rx: (0.5 - ny) * 11,
      ry: (nx - 0.5) * 13,
      px: (nx - 0.5) * 26,
      py: (ny - 0.5) * 20,
    });
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
  };

  const scrollToWelcome = () => {
    const el = document.getElementById('welcome-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={heroRef}
      data-intro-blank={isIntroBlank ? 'true' : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-[100dvh] flex items-center pt-18 pb-16 sm:pt-24 sm:pb-20 overflow-hidden bg-[#0A0A0A]"
    >
      {/* Technical Grid Layer */}
      <div
        aria-hidden="true"
        className="intro-fade-layer absolute inset-0 bg-tech-grid opacity-60 pointer-events-none"
        style={{
          transform: prefersReduced
            ? undefined
            : `translate3d(${tilt.px * -0.35}px, ${tilt.py * -0.35}px, 0)`,
          transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />

      {/* Ambient Golden Stage Beams */}
      <div
        aria-hidden="true"
        className="intro-fade-layer absolute -top-24 right-[-15%] w-[360px] h-[360px] sm:w-[640px] sm:h-[640px] rounded-full pointer-events-none animate-ambient-drift"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,0,0.22) 0%, rgba(255,213,74,0.06) 45%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="intro-fade-layer absolute -bottom-32 -left-20 w-[300px] h-[300px] sm:w-[520px] sm:h-[520px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,0,0.14) 0%, transparent 68%)',
        }}
      />

      {/* Interactive Golden Particle Network */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="intro-fade-layer absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Bottom fade vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-24 sm:h-32 bg-gradient-to-t from-[#0A0A0A] to-transparent pointer-events-none"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-8 items-center">
          {/* Visual Centerpiece: Shows FIRST on mobile for immediate brand impact, RIGHT on desktop */}
          <motion.div
            initial={skipMotionInitial ? false : { opacity: 0, scale: 0.92 }}
            animate={ready ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="order-1 lg:order-2 lg:col-span-5 flex flex-col items-center justify-center"
          >
            <div
              className="relative w-[196px] h-[196px] sm:w-[300px] sm:h-[300px] lg:w-[410px] lg:h-[410px] flex items-center justify-center"
              style={{
                transform: prefersReduced
                  ? undefined
                  : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Radial spotlight aura */}
              <div
                aria-hidden="true"
                className="intro-fade-layer absolute inset-4 sm:inset-8 rounded-full blur-2xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(245,184,0,0.28) 0%, rgba(245,184,0,0.04) 60%, transparent 76%)',
                }}
              />

              {/* Layered Futuristic Orbital & Hex Circuitry SVG */}
              <svg
                viewBox="0 0 400 400"
                className="intro-fade-layer absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <circle
                  cx="200"
                  cy="200"
                  r="190"
                  fill="none"
                  stroke="#2C2C2C"
                  strokeWidth="1"
                />
                {/* Hexagonal technical frame */}
                <polygon
                  points="200,24 352,112 352,288 200,376 48,288 48,112"
                  fill="none"
                  stroke="rgba(245,184,0,0.16)"
                  strokeWidth="1"
                />
                {/* Outer segmented gold orbit */}
                <circle
                  cx="200"
                  cy="200"
                  r="168"
                  fill="none"
                  stroke="rgba(245,184,0,0.5)"
                  strokeWidth="1.4"
                  strokeDasharray="22 10 4 10"
                >
                  {!prefersReduced && (
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="0 200 200"
                      to="360 200 200"
                      dur="38s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>

                {/* Counter-rotating Inner Technical Ring */}
                <circle
                  cx="200"
                  cy="200"
                  r="138"
                  fill="none"
                  stroke="rgba(255,213,74,0.34)"
                  strokeWidth="1.2"
                  strokeDasharray="68 20 8 20"
                >
                  {!prefersReduced && (
                    <animateTransform
                      attributeName="transform"
                      type="rotate"
                      from="360 200 200"
                      to="0 200 200"
                      dur="26s"
                      repeatCount="indefinite"
                    />
                  )}
                </circle>

                {/* Cardinal Circuit Ticks */}
                <g stroke="#F5B800" strokeWidth="1.6" strokeLinecap="round" opacity="0.85">
                  <line x1="200" y1="6" x2="200" y2="24" />
                  <line x1="200" y1="376" x2="200" y2="394" />
                  <line x1="6" y1="200" x2="24" y2="200" />
                  <line x1="376" y1="200" x2="394" y2="200" />
                </g>

                {/* Circuit traces */}
                <g stroke="rgba(245,184,0,0.3)" strokeWidth="1.1" fill="none">
                  <path d="M52 108 L94 108 L118 132" />
                  <path d="M348 292 L306 292 L282 268" />
                  <path d="M342 94 L300 94 L278 116" />
                  <path d="M58 306 L100 306 L122 284" />
                </g>
                <g fill="#FFD54A" opacity="0.85">
                  <circle cx="52" cy="108" r="2.8" />
                  <circle cx="348" cy="292" r="2.8" />
                  <circle cx="342" cy="94" r="2.8" />
                  <circle cx="58" cy="306" r="2.8" />
                </g>
              </svg>

              {/* Center Official PINNACLE Logo Pedestal */}
              <div
                id="hero-pedestal"
                className="relative z-10 w-32 h-32 sm:w-48 sm:h-48 lg:w-56 lg:h-56 rounded-full bg-[#161616]/95 border border-[#F5B800]/30 flex items-center justify-center p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_40px_rgba(245,184,0,0.16)]"
                style={{
                  transform: prefersReduced
                    ? undefined
                    : `translate3d(${tilt.px * 0.28}px, ${tilt.py * 0.28}px, 0)`,
                  transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <img
                  src={BRAND_ASSETS.pinnacleLogo}
                  alt="Pinnacle 27 official emblem"
                  className="w-full h-full object-contain drop-shadow-[0_0_24px_rgba(245,184,0,0.35)]"
                  style={{scale: "1.3"}}
                />
              </div>
            </div>

            {/* Official College Lockup beneath core (desktop & tablet) */}
            <div data-intro-reveal className="hidden sm:flex mt-10 items-center justify-center gap-4 opacity-90">
              <img
                src={BRAND_ASSETS.collegeLogo}
                alt="Easwari Engineering College Autonomous Chennai"
                className="h-9 lg:h-15 w-auto object-contain"
              />
              <span aria-hidden="true" className="h-7 w-px bg-[#2C2C2C]" />
              <img
                src={BRAND_ASSETS.associationShield}
                alt="Department of Information Technology Student Association"
                className="h-11 lg:h-23 w-auto object-contain"
              />
            </div>
          </motion.div>

          {/* Editorial Content Column: Thumb-reachable CTAs on mobile, Left on desktop */}
          <div className="order-2 lg:order-1 lg:col-span-7 space-y-4 sm:space-y-6 text-center lg:text-left">
            <motion.p
              data-intro-reveal
              initial={skipMotionInitial ? false : { opacity: 0, y: 14 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="font-mono-tech text-[11px] sm:text-[13px] tracking-[0.12em] sm:tracking-[0.14em] text-[#A8A8A8]"
            >
              {SYMPOSIUM_CONFIG.department}{' '}
              <span className="text-[#F5B800] mx-1">·</span>{' '}
              {SYMPOSIUM_CONFIG.college}
            </motion.p>

            <motion.h1
              data-intro-reveal
              data-intro-scramble
              initial={
                skipMotionInitial ? false : { opacity: 0, y: 24, filter: 'blur(8px)' }
              }
              animate={
                ready ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}
              }
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="font-tech font-extrabold tracking-[0.06em] leading-[1.02] text-[#F5F5F5]"
              style={{ fontSize: 'clamp(2.2rem, 7.5vw, 4.75rem)' }}
            >
              PINNACLE<span className="text-gold-gradient">&apos;27</span>
            </motion.h1>

            <motion.div
              data-intro-reveal
              initial={skipMotionInitial ? false : { opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-1.5 sm:space-y-2"
            >
              <h2 className="font-display text-lg sm:text-2xl lg:text-3xl font-bold text-[#F5F5F5] tracking-tight">
                {SYMPOSIUM_CONFIG.subtitle}
              </h2>
              <p
                data-intro-scramble
                className="font-mono-tech text-xs sm:text-base tracking-[0.2em] uppercase text-[#F5B800]"
              >
                {SYMPOSIUM_CONFIG.tagline}
              </p>
            </motion.div>

            <motion.p
              data-intro-reveal
              initial={skipMotionInitial ? false : { opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="text-sm sm:text-lg text-[#A8A8A8] leading-relaxed max-w-2xl mx-auto lg:mx-0"
            >
              Join Pinnacle&apos;27 and explore our wide range of technical, fiesta,
              title and online events. Whether you code, design, play, debate or
              create, there is a stage waiting for you.
            </motion.p>

            {/* Primary Actions — Explore Events, Register Now, and Login / Go to Dashboard */}
            <motion.div
              data-intro-reveal
              initial={skipMotionInitial ? false : { opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.55, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="pt-2 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4"
            >
              <MagneticButton
                variant="primary"
                onClick={onExploreEvents}
                className="w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-180 group-hover:translate-x-1" />
              </MagneticButton>
              <MagneticButton
                variant="secondary"
                onClick={onQuickRegister}
                className="w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm"
              >
                <span>Register Now</span>
              </MagneticButton>
              {isAuthenticated ? (
                <MagneticButton
                  variant="secondary"
                  onClick={onGoToDashboard}
                  className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm border-[#F5B800]/60 text-[#F5B800] hover:bg-[#F5B800]/10"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Go to Dashboard</span>
                </MagneticButton>
              ) : (
                <MagneticButton
                  variant="secondary"
                  onClick={onLoginClick}
                  className="col-span-2 sm:col-span-1 w-full sm:w-auto min-h-[48px] px-4 sm:px-6 text-xs sm:text-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </MagneticButton>
              )}
            </motion.div>

            {/* Clean Unboxed Key Metadata */}
            <motion.div
              data-intro-reveal
              initial={skipMotionInitial ? false : { opacity: 0 }}
              animate={ready ? { opacity: 1 } : {}}
              transition={{ duration: 0.6, delay: 0.44 }}
              className="pt-4 border-t border-[#2C2C2C]/80 flex flex-wrap items-center justify-center lg:justify-start gap-x-3 sm:gap-x-6 gap-y-1.5 text-[11px] sm:text-sm text-[#A8A8A8] font-mono-tech"
            >
              <span>15 Events</span>
              <span aria-hidden="true" className="text-[#F5B800]">
                /
              </span>
              <span>4 Categories</span>
              <span aria-hidden="true" className="text-[#F5B800]">
                /
              </span>
              <span>8-Hour Hackathon</span>
              <span aria-hidden="true" className="text-[#F5B800]">
                /
              </span>
              <span>Chennai</span>
            </motion.div>

            {/* Mobile College Logo Lockup */}
            <div data-intro-reveal className="sm:hidden pt-3 flex items-center justify-center gap-3 opacity-85">
              <img
                src={BRAND_ASSETS.collegeLogo}
                alt="Easwari Engineering College Autonomous Chennai"
                className="h-8 w-auto object-contain"
              />
              <span aria-hidden="true" className="h-6 w-px bg-[#2C2C2C]" />
              <img
                src={BRAND_ASSETS.associationShield}
                alt="Department of Information Technology Student Association"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Scroll Down Indicator */}
      <button
        type="button"
        onClick={scrollToWelcome}
        aria-label="Scroll down to Welcome section"
        className="intro-fade-layer hidden sm:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-10 flex-col items-center gap-1.5 text-xs font-mono-tech tracking-widest text-[#A8A8A8] hover:text-[#F5B800] transition-colors"
      >
        <span>Scroll</span>
        <ChevronDown className="w-4 h-4 animate-bounce text-[#F5B800]" />
      </button>
    </section>
  );
}
