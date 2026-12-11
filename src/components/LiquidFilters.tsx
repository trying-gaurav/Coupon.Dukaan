/**
 * SVG filter definitions for Apple-like Liquid Glass button ripple distortion.
 * Uses feTurbulence + feDisplacementMap on hover/focus (disabled in Firefox & reduced-motion).
 */
export function LiquidFilters() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      focusable="false"
    >
      <defs>
        <filter id="liquid-glass-ripple" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.018 0.032"
            numOctaves="2"
            seed="7"
            result="noise"
          >
            <animate
              attributeName="baseFrequency"
              dur="4s"
              values="0.018 0.032;0.026 0.044;0.018 0.032"
              repeatCount="indefinite"
            />
          </feTurbulence>
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="9"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
