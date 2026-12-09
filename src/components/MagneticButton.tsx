import { ReactNode, useRef, useState, MouseEvent } from 'react';
import { useReducedMotion } from 'motion/react';

interface MagneticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

export function MagneticButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  className = '',
  disabled = false,
  ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const prefersReduced = useReducedMotion();

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || disabled || !ref.current) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    setOffset({
      x: Math.max(-8, Math.min(8, relX * 0.16)),
      y: Math.max(-6, Math.min(6, relY * 0.18)),
    });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  const baseStyles =
    'group relative inline-flex items-center justify-center gap-2.5 rounded-lg font-semibold text-sm tracking-wide whitespace-nowrap shrink-0 transition-all duration-180 active:scale-[0.97] disabled:opacity-60 disabled:cursor-not-allowed';

  const variantStyles = {
    primary:
      'bg-[#F5B800] text-[#0A0A0A] px-6 py-3.5 hover:bg-[#FFD54A] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-6px_rgba(245,184,0,0.45)]',
    secondary:
      'bg-[#161616] text-[#F5F5F5] border border-[#2C2C2C] px-6 py-3.5 hover:border-[#F5B800] hover:text-[#F5B800] hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-10px_rgba(245,184,0,0.3)]',
    ghost:
      'bg-transparent text-[#F5F5F5] px-4 py-2.5 hover:text-[#F5B800]',
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
