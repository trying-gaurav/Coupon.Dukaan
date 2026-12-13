import { useTheme } from '../context/ThemeContext';

/**
 * Lightweight Nitrogen Spectrum hero glow using pure multi-stop gradients
 * (zero CSS filter: blur() passes so zooming & scrolling stay 60fps on all devices).
 */
export function NitrogenSpectrumBg({ settled = true }: { settled?: boolean }) {
  const { isLight } = useTheme();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 [contain:layout_paint_style] ${
        settled ? 'opacity-100' : 'opacity-40'
      }`}
    >
      {/* Subtle base haze */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 90% 60% at 50% 25%, rgba(253, 224, 71, 0.24), rgba(247, 245, 240, 0.92) 75%)'
            : 'radial-gradient(ellipse 90% 60% at 50% 35%, rgba(11, 59, 58, 0.45), rgba(0, 0, 0, 0.96) 75%)',
        }}
      />

      {/* Zero-blur soft radial spectrum orbs */}
      <div
        className={`absolute -left-24 -top-6 h-96 w-96 rounded-full ${
          isLight ? 'opacity-20' : 'opacity-30'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(25, 240, 224, 0.85) 0%, rgba(25, 240, 224, 0.25) 38%, transparent 70%)',
        }}
      />
      <div
        className={`absolute -right-24 top-0 h-[26rem] w-[26rem] rounded-full ${
          isLight ? 'opacity-18' : 'opacity-28'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(255, 31, 208, 0.85) 0%, rgba(255, 31, 208, 0.24) 40%, transparent 70%)',
        }}
      />
      <div
        className={`absolute bottom-0 left-1/4 h-80 w-96 rounded-full ${
          isLight ? 'opacity-24' : 'opacity-22'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(248, 248, 26, 0.75) 0%, rgba(255, 90, 31, 0.35) 38%, transparent 72%)',
        }}
      />

      {/* Soft horizontal spectrum band glow without blur filter */}
      <div
        className={`absolute inset-x-0 top-[12%] h-[360px] ${
          isLight ? 'opacity-24' : 'opacity-55'
        }`}
        style={{
          background:
            'radial-gradient(ellipse 68% 44% at 32% 45%, rgba(25, 240, 224, 0.38), transparent 72%), radial-gradient(ellipse 62% 44% at 52% 48%, rgba(248, 248, 26, 0.3), transparent 72%), radial-gradient(ellipse 64% 46% at 72% 52%, rgba(255, 31, 208, 0.36), transparent 74%)',
        }}
      />

      {/* Soft contrast vignette so hero copy keeps crisp 4.5:1+ contrast */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'linear-gradient(180deg, rgba(247,245,240,0.22) 0%, rgba(247,245,240,0.52) 60%, #F7F5F0 100%)'
            : 'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.5) 60%, #000000 100%)',
        }}
      />
    </div>
  );
}
