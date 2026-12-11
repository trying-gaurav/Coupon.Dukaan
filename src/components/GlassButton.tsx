import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  accent?: 'cyan' | 'magenta' | 'amber';
  icon?: React.ReactNode;
  subtitle?: string;
}

const ACCENT_MAP = {
  cyan: {
    ring: 'hover:border-[#19F0E0]/60',
    glow: 'from-[#19F0E0]/25 via-[#F8F81A]/10 to-transparent',
    iconBg: 'bg-[#19F0E0]/15 text-[#19F0E0]',
  },
  magenta: {
    ring: 'hover:border-[#FF1FD0]/60',
    glow: 'from-[#FF1FD0]/25 via-[#E8163C]/10 to-transparent',
    iconBg: 'bg-[#FF1FD0]/15 text-[#FF1FD0]',
  },
  amber: {
    ring: 'hover:border-[#F8F81A]/60',
    glow: 'from-[#F8F81A]/20 via-[#FF5A1F]/15 to-transparent',
    iconBg: 'bg-[#FF5A1F]/18 text-[#F8F81A]',
  },
};

/**
 * Hero-grade Apple Liquid Glass button with SVG feTurbulence liquid ripple
 * and an animated specular light sheen sweep.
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
      className={`liquid-glass liquid-glass-btn group flex min-h-[76px] w-full items-center justify-between gap-4 rounded-2xl px-6 py-4 text-left active:scale-[0.98] ${theme.ring} ${className}`}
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
          <span className="text-base font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap">
            {children}
          </span>
          {subtitle && (
            <span className="text-xs text-[#F4F1EA]/65 line-clamp-1">{subtitle}</span>
          )}
        </span>
      </span>

      <span
        aria-hidden="true"
        className="relative z-10 text-sm text-[#F4F1EA]/50 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:text-[#F4F1EA]"
      >
        →
      </span>
    </button>
  );
}
