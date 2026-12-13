import React from 'react';

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  accent?: 'cyan' | 'magenta' | 'amber';
  icon?: React.ReactNode;
  subtitle?: string;
}

const ACCENT_MAP = {
  cyan: {
    surface:
      'border-teal-600/40 bg-white/90 shadow-[0_10px_28px_-10px_rgba(15,118,110,0.22)] hover:border-teal-700 hover:bg-white dark:border-[#19F0E0]/65 dark:bg-[#081518]/92 dark:shadow-[0_12px_32px_-8px_rgba(25,240,224,0.36)] dark:hover:border-[#19F0E0] dark:hover:bg-[#0B1D22]',
    glow: 'from-teal-500/15 via-amber-400/10 to-transparent dark:from-[#19F0E0]/25 dark:via-[#F8F81A]/10 dark:to-transparent',
    iconBg:
      'bg-teal-600/12 text-teal-800 border border-teal-600/30 dark:bg-[#19F0E0]/20 dark:text-[#19F0E0] dark:border-[#19F0E0]/40',
    arrow: 'text-teal-700 dark:text-[#19F0E0]',
  },
  magenta: {
    surface:
      'border-pink-600/40 bg-white/90 shadow-[0_10px_28px_-10px_rgba(190,24,93,0.20)] hover:border-pink-700 hover:bg-white dark:border-[#FF1FD0]/65 dark:bg-[#170814]/92 dark:shadow-[0_12px_32px_-8px_rgba(255,31,208,0.36)] dark:hover:border-[#FF1FD0] dark:hover:bg-[#220B1D]',
    glow: 'from-pink-500/15 via-rose-500/10 to-transparent dark:from-[#FF1FD0]/25 dark:via-[#E8163C]/10 dark:to-transparent',
    iconBg:
      'bg-pink-600/12 text-pink-800 border border-pink-600/30 dark:bg-[#FF1FD0]/20 dark:text-[#FF1FD0] dark:border-[#FF1FD0]/40',
    arrow: 'text-pink-700 dark:text-[#FF1FD0]',
  },
  amber: {
    surface:
      'border-amber-600/45 bg-white/90 shadow-[0_10px_28px_-10px_rgba(180,83,9,0.20)] hover:border-amber-700 hover:bg-white dark:border-[#F8F81A]/65 dark:bg-[#171307]/92 dark:shadow-[0_12px_32px_-8px_rgba(248,248,26,0.32)] dark:hover:border-[#F8F81A] dark:hover:bg-[#211A09]',
    glow: 'from-amber-400/20 via-orange-500/12 to-transparent dark:from-[#F8F81A]/20 dark:via-[#FF5A1F]/15 dark:to-transparent',
    iconBg:
      'bg-amber-500/15 text-amber-800 border border-amber-600/30 dark:bg-[#FF5A1F]/22 dark:text-[#F8F81A] dark:border-[#F8F81A]/40',
    arrow: 'text-amber-700 dark:text-[#F8F81A]',
  },
};

/**
 * High-contrast Apple Liquid Glass button with clear accent border,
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
      className={`liquid-glass-btn group relative flex min-h-[76px] w-full min-w-0 items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left backdrop-blur-xl transition-all active:scale-[0.98] lg:px-5 lg:py-4 ${theme.surface} ${className}`}
    >
      {/* Liquid SVG displacement layer on hover */}
      <span
        aria-hidden="true"
        className={`liquid-glass-btn-fx bg-gradient-to-br ${theme.glow}`}
      />

      {/* Ambient specular glass sheen sweep */}
      <span
        aria-hidden="true"
        className="liquid-sheen-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent dark:via-white/15"
      />

      <span className="relative z-10 flex min-w-0 items-center gap-3 lg:gap-4">
        {icon && (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 group-hover:rotate-3 lg:h-11 lg:w-11 ${theme.iconBg}`}
          >
            {icon}
          </span>
        )}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold tracking-tight text-slate-900 lg:text-base dark:text-white">
            {children}
          </span>
          {subtitle && (
            <span className="text-xs text-slate-600 line-clamp-1 dark:text-[#F4F1EA]/80">
              {subtitle}
            </span>
          )}
        </span>
      </span>

      <span
        aria-hidden="true"
        className={`relative z-10 shrink-0 text-base font-bold transition-transform duration-200 group-hover:translate-x-1.5 ${theme.arrow}`}
      >
        →
      </span>
    </button>
  );
}
