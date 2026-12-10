import React, { useRef, useState } from 'react';
import { useUi3D } from '../context/Ui3DContext';

export type TactileButtonVariant =
  | 'primary'
  | 'violet'
  | 'turquoise'
  | 'coral'
  | 'tangerine'
  | 'surface'
  | 'ghost';

interface Ripple3D {
  id: number;
  x: number;
  y: number;
}

interface Tactile3DButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileButtonVariant;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  disable3D?: boolean;
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<TactileButtonVariant, string> = {
  primary:
    'bg-[#F5F0E8] text-[#101024] border border-[#F5F0E8]/70 shadow-[0_5px_0_0_rgba(185,175,165,0.65),0_10px_22px_rgba(16,16,36,0.55)] hover:bg-[#FFFBF4]',
  violet:
    'bg-[#9B70FF] text-[#101024] border border-[#D8C9FF]/50 shadow-[0_5px_0_0_#5934B3,0_10px_22px_rgba(155,112,255,0.3)] hover:bg-[#AA85FF]',
  turquoise:
    'bg-[#53DCCB] text-[#101024] border border-[#A5F5EB]/50 shadow-[0_5px_0_0_#248A7E,0_10px_20px_rgba(83,220,203,0.24)] hover:bg-[#6BE5D6]',
  coral:
    'bg-[#FF806E] text-[#101024] border border-[#FFB8AE]/50 shadow-[0_5px_0_0_#A63C2E,0_10px_20px_rgba(255,128,110,0.25)] hover:bg-[#FF9585]',
  tangerine:
    'bg-[#FFB15E] text-[#101024] border border-[#FFD4A3]/50 shadow-[0_5px_0_0_#A8641B,0_10px_20px_rgba(255,177,94,0.25)] hover:bg-[#FFC07A]',
  surface:
    'bg-[#1D1B3F] text-[#F5F0E8] border border-[#D8C9FF]/20 shadow-[0_4px_0_0_#0B0A1B,0_6px_14px_rgba(10,10,28,0.45)] hover:border-[#9B70FF]/55 hover:bg-[#272454]',
  ghost:
    'bg-transparent text-[#D8C9FF]/85 border border-[#D8C9FF]/15 hover:border-[#9B70FF]/45 hover:bg-[#30205C]/40 hover:text-[#F5F0E8]',
};

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'px-2.5 py-1.5 text-xs rounded-lg',
  sm: 'px-3.5 py-2 text-xs rounded-xl',
  md: 'px-5 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-sm rounded-xl',
};

export const Tactile3DButton: React.FC<Tactile3DButtonProps> = ({
  variant = 'surface',
  size = 'sm',
  active = false,
  disable3D = false,
  className = '',
  onClick,
  onPointerMove,
  onPointerLeave,
  onPointerDown,
  onPointerUp,
  disabled,
  children,
  ...rest
}) => {
  const { enable3DButtons } = useUi3D();
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, pressed: false, gx: 50, gy: 50 });
  const [ripples, setRipples] = useState<Ripple3D[]>([]);
  const nextRippleId = useRef(1);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const allow3D = enable3DButtons && !disable3D && !reducedMotion && !disabled;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (allow3D && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / Math.max(1, rect.width);
      const py = (e.clientY - rect.top) / Math.max(1, rect.height);
      const ry = (px - 0.5) * 14;
      const rx = (0.5 - py) * 12;
      setTilt((prev) => ({
        ...prev,
        rx,
        ry,
        gx: Math.round(px * 100),
        gy: Math.round(py * 100),
      }));
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    setTilt({ rx: 0, ry: 0, pressed: false, gx: 50, gy: 50 });
    onPointerLeave?.(e);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (allow3D) {
      setTilt((prev) => ({ ...prev, pressed: true }));
    }
    onPointerDown?.(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    setTilt((prev) => ({ ...prev, pressed: false }));
    onPointerUp?.(e);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!reducedMotion && !disabled && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = nextRippleId.current++;
      setRipples((prev) => [...prev.slice(-2), { id, x, y }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 500);
    }
    onClick?.(e);
  };

  const transformStyle = allow3D
    ? `perspective(800px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(
        2
      )}deg) translateY(${tilt.pressed ? '3px' : '0px'}) scale(${
        tilt.pressed ? 0.97 : 1
      })`
    : undefined;

  return (
    <button
      ref={btnRef}
      type={rest.type ?? 'button'}
      disabled={disabled}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{
        transform: transformStyle,
        transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 140ms ease, background-color 150ms ease',
        ...(tilt.pressed && variant !== 'ghost'
          ? { boxShadow: '0 1px 0 0 rgba(16,16,36,0.9), 0 3px 8px rgba(16,16,36,0.45)' }
          : {}),
      }}
      className={`btn-3d-wrap relative inline-flex items-center justify-center gap-2 overflow-hidden font-semibold tracking-tight whitespace-nowrap shrink-0 cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9B70FF] ${
        SIZE_CLASSES[size]
      } ${VARIANT_CLASSES[variant]} ${
        active ? 'ring-2 ring-[#F5F0E8]/45' : ''
      } ${className}`}
      {...rest}
    >
      {/* Dynamic 3D Specular Sheen on Hover */}
      {allow3D && (
        <span
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 62%)`,
          }}
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 hover:opacity-100"
        />
      )}

      {/* 3D Orbital Click Shockwave Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          style={{ left: r.x, top: r.y }}
          className="animate-click-ring-3d pointer-events-none absolute h-12 w-12 rounded-full border-2 border-white/75"
        />
      ))}

      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </button>
  );
};
