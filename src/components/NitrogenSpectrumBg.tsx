import { useTheme } from '../context/ThemeContext';

/**
 * Soft horizontal wavy glowing bands & floating liquid spectrum orbs.
 * Adapts seamlessly between Dark Mode (Nitrogen Spectrum over #000000)
 * and Light Mode (Sunlit pastel prism haze over #F7F5F0).
 */
export function NitrogenSpectrumBg({ settled = true }: { settled?: boolean }) {
  const { isLight } = useTheme();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${
        settled ? 'opacity-100' : 'opacity-40'
      }`}
    >
      {/* Subtle base haze */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? 'radial-gradient(ellipse 90% 60% at 50% 25%, rgba(253, 224, 71, 0.22), rgba(247, 245, 240, 0.92) 75%)'
            : 'radial-gradient(ellipse 90% 60% at 50% 35%, rgba(11, 59, 58, 0.45), rgba(0, 0, 0, 0.96) 75%)',
        }}
      />

      {/* Floating liquid spectrum orbs */}
      <div
        className={`prism-orb-float absolute -left-16 top-10 h-64 w-64 rounded-full blur-[80px] ${
          isLight ? 'opacity-25' : 'opacity-35'
        }`}
        style={{ background: 'radial-gradient(circle, #19F0E0 0%, transparent 70%)' }}
      />
      <div
        className={`prism-orb-float absolute right-[-4rem] top-16 h-72 w-72 rounded-full blur-[88px] ${
          isLight ? 'opacity-20' : 'opacity-30'
        }`}
        style={{
          animationDelay: '-4s',
          background: 'radial-gradient(circle, #FF1FD0 0%, transparent 70%)',
        }}
      />
      <div
        className={`prism-orb-float absolute bottom-4 left-1/3 h-56 w-56 rounded-full blur-[76px] ${
          isLight ? 'opacity-30' : 'opacity-25'
        }`}
        style={{
          animationDelay: '-8s',
          background: 'radial-gradient(circle, #F8F81A 0%, #FF5A1F 45%, transparent 75%)',
        }}
      />

      {/* Wavy spectrum band group A */}
      <div
        className={`spectrum-band-drift-a absolute -inset-x-24 top-[14%] h-[360px] blur-[58px] ${
          isLight ? 'opacity-28' : 'opacity-65'
        }`}
      >
        <div
          className="h-24 w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #19F0E0 22%, #F8F81A 52%, #FF5A1F 82%, transparent 100%)',
          }}
        />
        <div
          className="mt-6 h-24 w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 5%, #FF1FD0 28%, #E8163C 58%, #19F0E0 86%, transparent 100%)',
          }}
        />
      </div>

      {/* Wavy spectrum band group B */}
      <div
        className={`spectrum-band-drift-b absolute -inset-x-20 top-[36%] h-[280px] blur-[72px] ${
          isLight ? 'opacity-22' : 'opacity-45'
        }`}
      >
        <div
          className="h-28 w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #E8163C 20%, #FF1FD0 50%, #F8F81A 78%, transparent 100%)',
          }}
        />
      </div>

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
