const RIBBON = 'M0 200 C 240 80, 480 320, 720 200 S 1200 80, 1440 200 S 1920 320, 2160 200 S 2640 80, 2880 200 L2880 260 C 2640 140, 2400 380, 2160 260 S 1680 140, 1440 260 S 960 380, 720 260 S 240 140, 0 260 Z';

/** Soft drifting light ribbons. Only transforms animate, so it stays smooth on cheaper phones. */
export function Waves() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <style>{`@keyframes drift { to { transform: translateX(-50%) } } @media (prefers-reduced-motion: reduce) { .wave { animation: none !important } }`}</style>
      {[['#34d399', 18, 26, 0.28], ['#2dd4bf', 40, 38, 0.22], ['#60a5fa', 58, 52, 0.14]].map(([color, top, secs, opacity]) => (
        <svg key={color} className="wave absolute left-0 h-72 w-[200%] blur-xl" viewBox="0 0 2880 400" preserveAspectRatio="none"
          style={{ top: `${top}%`, opacity: opacity as number, animation: `drift ${secs}s linear infinite` }}>
          <path d={RIBBON} fill={color as string} />
        </svg>
      ))}
    </div>
  );
}
