/**
 * Soft horizontal wavy glowing bands & floating liquid spectrum orbs:
 * Cyan #19F0E0, Yellow #F8F81A, Red #E8163C, Magenta #FF1FD0, Orange #FF5A1F
 * slowly drifting over pure black (#000000) and dark teal haze (#0B3B3A).
 */
export function NitrogenSpectrumBg({ settled = true }: { settled?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${
        settled ? 'opacity-100' : 'opacity-40'
      }`}
    >
      {/* Subtle dark teal base haze */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 60% at 50% 35%, rgba(11, 59, 58, 0.45), rgba(0, 0, 0, 0.96) 75%)',
        }}
      />

      {/* Floating liquid spectrum orbs */}
      <div
        className="prism-orb-float absolute -left-16 top-10 h-64 w-64 rounded-full opacity-35 blur-[80px]"
        style={{ background: 'radial-gradient(circle, #19F0E0 0%, transparent 70%)' }}
      />
      <div
        className="prism-orb-float absolute right-[-4rem] top-16 h-72 w-72 rounded-full opacity-30 blur-[88px]"
        style={{
          animationDelay: '-4s',
          background: 'radial-gradient(circle, #FF1FD0 0%, transparent 70%)',
        }}
      />
      <div
        className="prism-orb-float absolute bottom-4 left-1/3 h-56 w-56 rounded-full opacity-25 blur-[76px]"
        style={{
          animationDelay: '-8s',
          background: 'radial-gradient(circle, #F8F81A 0%, #FF5A1F 45%, transparent 75%)',
        }}
      />

      {/* Wavy spectrum band group A */}
      <div className="spectrum-band-drift-a absolute -inset-x-24 top-[14%] h-[360px] opacity-65 blur-[58px]">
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
      <div className="spectrum-band-drift-b absolute -inset-x-20 top-[36%] h-[280px] opacity-45 blur-[72px]">
        <div
          className="h-28 w-full rounded-full"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #E8163C 20%, #FF1FD0 50%, #F8F81A 78%, transparent 100%)',
          }}
        />
      </div>

      {/* Soft dark glass vignette so hero copy keeps crisp 4.5:1+ contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.5) 60%, #000000 100%)',
        }}
      />
    </div>
  );
}
