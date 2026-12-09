import { useEffect, useState, useCallback } from 'react';
import { BRAND_ASSETS } from '../config/symposium';

interface IntroLoaderProps {
  onComplete: () => void;
}

const LETTERS = ['P', 'I', 'N', 'N', 'A', 'C', 'L', 'E'];
const TAGLINE_WORDS = ['Innovate.', 'Compete.', 'Conquer.'];

export function IntroLoader({ onComplete }: IntroLoaderProps) {
  const [visible, setVisible] = useState(false);

  const finishIntro = useCallback(() => {
    setVisible(false);
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const alreadyPlayed =
      typeof window !== 'undefined' && sessionStorage.getItem('pin27') === '1';

    if (prefersReduced || alreadyPlayed) {
      onComplete();
      return;
    }

    sessionStorage.setItem('pin27', '1');
    setVisible(true);

    const timer = window.setTimeout(() => {
      finishIntro();
    }, 2450);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        window.clearTimeout(timer);
        finishIntro();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [finishIntro, onComplete]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Pinnacle 27 opening introduction"
      onClick={finishIntro}
      className="fixed inset-0 z-[9999] grid place-items-center overflow-hidden cursor-pointer select-none"
    >
      {/* Left & Right Curtain Halves */}
      <div
        className="absolute top-0 bottom-0 left-0 w-1/2 bg-[#0A0A0A] border-r border-[#2C2C2C]/60"
        style={{
          animation: 'introOpenLeft 0.6s 1.8s cubic-bezier(0.77, 0, 0.18, 1) forwards',
        }}
      />
      <div
        className="absolute top-0 bottom-0 right-0 w-1/2 bg-[#0A0A0A] border-l border-[#2C2C2C]/60"
        style={{
          animation: 'introOpenRight 0.6s 1.8s cubic-bezier(0.77, 0, 0.18, 1) forwards',
        }}
      />

      {/* Ambient radial gold aura */}
      <div
        aria-hidden="true"
        className="absolute w-[420px] h-[420px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(245,184,0,0.14) 0%, rgba(245,184,0,0.03) 45%, transparent 70%)',
          animation: 'introFadeOut 0.3s 1.8s forwards',
        }}
      />

      {/* Center Stage */}
      <div
        className="relative z-10 flex flex-col items-center text-center px-6"
        style={{ animation: 'introFadeOut 0.3s 1.8s forwards' }}
      >
        {/* Logo + Ring */}
        <div className="relative w-32 h-32 flex items-center justify-center mb-6">
          <svg
            className="absolute inset-0 w-full h-full -rotate-90"
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="rgba(245,184,0,0.16)"
              strokeWidth="1"
            />
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#F5B800"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="290"
              strokeDashoffset="290"
              style={{
                animation: 'introRingDraw 0.7s 0.4s linear forwards',
              }}
            />
          </svg>

          {/* Subtle orbiting sparks */}
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-[spin_2.2s_linear_infinite]"
          >
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FFD54A] shadow-[0_0_10px_#F5B800]" />
            <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#F5B800]/70" />
          </div>

          <img
            src={BRAND_ASSETS.pinnacleLogo}
            alt="Pinnacle 27"
            className="w-20 h-20 object-contain drop-shadow-[0_0_20px_rgba(245,184,0,0.3)]"
            style={{
              animation: 'introLogoIn 0.4s cubic-bezier(0.22, 1, 0.36, 1) both',
            }}
          />
        </div>

        {/* Letter-by-letter Title */}
        <h1 className="font-tech text-3xl sm:text-5xl font-bold tracking-[0.14em] text-[#F5F5F5] flex items-baseline">
          {LETTERS.map((char, idx) => (
            <span
              key={char + idx}
              className="inline-block opacity-0"
              style={{
                animation: `introRise 0.5s cubic-bezier(0.22, 1, 0.36, 1) ${0.8 + idx * 0.04}s forwards`,
              }}
            >
              {char}
            </span>
          ))}
          <span
            className="inline-block opacity-0 text-[#F5B800] ml-0.5"
            style={{
              animation: 'introRise 0.5s cubic-bezier(0.22, 1, 0.36, 1) 1.12s forwards',
            }}
          >
            &apos;27
          </span>
        </h1>

        {/* 3-Stage Tagline */}
        <p className="mt-4 flex items-center gap-3 font-mono-tech text-xs sm:text-sm tracking-[0.22em] uppercase text-[#A8A8A8]">
          {TAGLINE_WORDS.map((word, idx) => (
            <span
              key={word}
              className="inline-block opacity-0"
              style={{
                animation: `introRise 0.4s cubic-bezier(0.22, 1, 0.36, 1) ${1.4 + idx * 0.1}s forwards`,
              }}
            >
              {word}
            </span>
          ))}
        </p>

        {/* Institution mark */}
        <div
          className="mt-8 opacity-0 flex items-center gap-3 text-[11px] text-[#A8A8A8]/80"
          style={{
            animation: 'introRise 0.4s cubic-bezier(0.22, 1, 0.36, 1) 1.2s forwards',
          }}
        >
          <img
            src={BRAND_ASSETS.collegeLogo}
            alt="Easwari Engineering College"
            className="h-6 w-auto object-contain opacity-85"
          />
        </div>
      </div>

      {/* Skip button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishIntro();
        }}
        className="fixed bottom-6 right-6 z-20 px-4 py-2 text-xs font-mono-tech tracking-wider text-[#A8A8A8] hover:text-[#F5B800] border border-[#2C2C2C] hover:border-[#F5B800]/60 bg-[#161616]/80 rounded-md transition-colors"
      >
        Skip Intro
      </button>
    </div>
  );
}
