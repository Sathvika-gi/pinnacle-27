import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface CountdownTimerProps {
  targetIsoDate: string | null;
}

interface TimeParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  completed: boolean;
  configured: boolean;
}

function computeTimeParts(targetIsoDate: string | null): TimeParts {
  if (!targetIsoDate) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      completed: false,
      configured: false,
    };
  }

  const targetMs = new Date(targetIsoDate).getTime();
  if (Number.isNaN(targetMs)) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      completed: false,
      configured: false,
    };
  }

  const diff = Math.max(0, targetMs - Date.now());
  if (diff === 0) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      completed: true,
      configured: true,
    };
  }

  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    completed: false,
    configured: true,
  };
}

function DigitBox({
  value,
  label,
  pulseZero,
}: {
  value: string;
  label: string;
  pulseZero: boolean;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border bg-[#0A0A0A]/90 px-2 py-3.5 sm:px-6 sm:py-7 w-full sm:min-w-[116px] transition-all duration-300 ${
        pulseZero
          ? 'border-[#F5B800] shadow-[0_0_28px_rgba(245,184,0,0.45)]'
          : 'border-[#2C2C2C] shadow-[0_12px_32px_-12px_rgba(245,184,0,0.22)]'
      }`}
    >
      <div className="overflow-hidden">
        <span
          key={prefersReduced ? 'static' : value}
          className={`block font-tech text-2xl sm:text-5xl font-extrabold tracking-wider text-[#F5B800] tabular-nums ${
            prefersReduced ? '' : 'digit-flip'
          }`}
        >
          {value}
        </span>
      </div>
      <span className="mt-1.5 font-mono-tech text-[9px] sm:text-xs tracking-[0.14em] sm:tracking-[0.2em] uppercase text-[#A8A8A8]">
        {label}
      </span>
    </div>
  );
}

export function CountdownTimer({ targetIsoDate }: CountdownTimerProps) {
  const [time, setTime] = useState<TimeParts>(() => computeTimeParts(targetIsoDate));

  useEffect(() => {
    setTime(computeTimeParts(targetIsoDate));
    if (!targetIsoDate) return;

    const interval = window.setInterval(() => {
      setTime(computeTimeParts(targetIsoDate));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [targetIsoDate]);

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] uppercase text-[#A8A8A8]">
          Hackathon Begins In
        </p>
        <p className="font-mono-tech text-[11px] sm:text-xs text-[#F5B800]">
          {!time.configured
            ? 'Schedule: To be announced'
            : time.completed
              ? 'Hackathon Start Reached'
              : 'Live Countdown'}
        </p>
      </div>

      {/* 7-track responsive grid fits 375px mobile cleanly on one single row */}
      <div
        role="timer"
        aria-live="off"
        aria-label="Hackathon countdown timer"
        className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:inline-grid items-center gap-1.5 sm:gap-4 w-full sm:w-auto"
      >
        <DigitBox value={time.days} label="Days" pulseZero={time.completed} />
        <span className="font-tech text-lg sm:text-4xl text-[#FFD54A] animate-pulse select-none text-center">
          :
        </span>
        <DigitBox value={time.hours} label="Hours" pulseZero={time.completed} />
        <span className="font-tech text-lg sm:text-4xl text-[#FFD54A] animate-pulse select-none text-center">
          :
        </span>
        <DigitBox value={time.minutes} label="Mins" pulseZero={time.completed} />
        <span className="font-tech text-lg sm:text-4xl text-[#FFD54A] animate-pulse select-none text-center">
          :
        </span>
        <DigitBox value={time.seconds} label="Secs" pulseZero={time.completed} />
      </div>
    </div>
  );
}
