import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  accent?: 'cyan' | 'magenta' | 'amber';
  icon?: React.ReactNode;
  subtitle?: string;
}

const ACCENT_MAP = {
  cyan: {
    surface:
      'border-[#19F0E0]/65 bg-[#081518]/92 shadow-[0_12px_32px_-8px_rgba(25,240,224,0.36)] hover:border-[#19F0E0] hover:bg-[#0B1D22]',
    glow: 'from-[#19F0E0]/25 via-[#F8F81A]/10 to-transparent',
    iconBg: 'bg-[#19F0E0]/20 text-[#19F0E0] border border-[#19F0E0]/40',
    arrow: 'text-[#19F0E0]',
  },
  magenta: {
    surface:
      'border-[#FF1FD0]/65 bg-[#170814]/92 shadow-[0_12px_32px_-8px_rgba(255,31,208,0.36)] hover:border-[#FF1FD0] hover:bg-[#220B1D]',
    glow: 'from-[#FF1FD0]/25 via-[#E8163C]/10 to-transparent',
    iconBg: 'bg-[#FF1FD0]/20 text-[#FF1FD0] border border-[#FF1FD0]/40',
    arrow: 'text-[#FF1FD0]',
  },
  amber: {
    surface:
      'border-[#F8F81A]/65 bg-[#171307]/92 shadow-[0_12px_32px_-8px_rgba(248,248,26,0.32)] hover:border-[#F8F81A] hover:bg-[#211A09]',
    glow: 'from-[#F8F81A]/20 via-[#FF5A1F]/15 to-transparent',
    iconBg: 'bg-[#FF5A1F]/22 text-[#F8F81A] border border-[#F8F81A]/40',
    arrow: 'text-[#F8F81A]',
  },
};

/**
 * High-contrast Apple Liquid Glass button with clear neon border,
 * SVG feTurbulence liquid ripple, and animated specular sheen sweep.
 */
export function GlassButton({
  accent = 'cyan',
  icon,
  subtitle,
  children,
  className = '',
  ...props
}: GlassButtonProps) {
  const theme = ACCENT_MAP[accent];

  return (
    <button
      {...props}
      className={`liquid-glass-btn group relative flex min-h-[78px] w-full items-center justify-between gap-4 rounded-2xl border px-6 py-4 text-left backdrop-blur-xl transition-all active:scale-[0.98] ${theme.surface} ${className}`}
    >
      {/* Liquid SVG displacement layer on hover */}
      <span
        aria-hidden="true"
        className={`liquid-glass-btn-fx bg-gradient-to-br ${theme.glow}`}
      />
      {/* Ambient specular glass sheen sweep */}
      <span
        aria-hidden="true"
        className="liquid-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent"
      />
      <span className="relative z-10 flex items-center gap-4">
        {icon && (
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3 ${theme.iconBg}`}
          >
            {icon}
          </span>
        )}
        <span className="flex flex-col">
          <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap">
            {children}
          </span>
          {subtitle && (
            <span className="text-xs text-[#F4F1EA]/80 line-clamp-1">{subtitle}</span>
          )}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`relative z-10 text-base font-bold transition-transform duration-200 group-hover:translate-x-1.5 ${theme.arrow}`}
      >
        →
      </span>
    </button>
  );
}
