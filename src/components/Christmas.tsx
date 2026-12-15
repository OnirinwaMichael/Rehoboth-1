import React, { useEffect, useState } from 'react';
import { cn } from '../lib/utils';
import { isFestiveSeason } from '../lib/season';

/** "Merry Christmas" with letters that rise and shimmer one after another. */
const Greeting = ({ className }: { className?: string }) => {
  let i = 0;
  return (
    <p className={cn('xmas-greeting', className)} aria-label="Merry Christmas">
      {['Merry', 'Christmas'].map((word) => (
        <span key={word} aria-hidden="true" className="inline-block whitespace-nowrap mx-[0.15em]">
          {word.split('').map((ch) => (
            <span key={i} className="xmas-letter" style={{ animationDelay: `${i++ * 0.12}s` }}>{ch}</span>
          ))}
        </span>
      ))}
    </p>
  );
};

// Fixed positions (percent) so the sky does not reshuffle on every render.
const SKY = [[4,18],[11,62],[17,30],[24,8],[31,48],[39,16],[47,70],[55,10],[63,42],[69,20],[76,66],[83,12],[90,46],[96,24],[8,86],[93,80]];

const Flake = () => (
  <svg viewBox="-10 -10 20 20" className="w-full h-full" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round">
    {[0, 60, 120].map((r) => <path key={r} d="M0 -9 V9 M-3 -7 L0 -4 L3 -7 M-3 7 L0 4 L3 7" transform={`rotate(${r})`} />)}
  </svg>
);

const Sky = () => (
  <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
    {SKY.map(([x, y], n) => (
      <span key={n} className="xmas-flake absolute opacity-70"
        style={{ left: `${x}%`, top: `${y}%`, width: 7 + (n % 4) * 3, height: 7 + (n % 4) * 3, animationDelay: `-${(n % 8) * 0.9}s` }}>
        <Flake />
      </span>
    ))}
  </div>
);

const Scene = ({ className }: { className?: string }) => {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 360 200" className={className} role="img"
      aria-label="Christmas tree, the star of Bethlehem and baby Jesus glowing in the manger">
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#fef3c7" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#fbbf24" stopOpacity="0.45" />
          <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        {([['red', '#fca5a5', '#b91c1c'], ['gold', '#fef08a', '#d97706'], ['leaf', '#4ade80', '#14532d'], ['snow', '#ffffff', '#cbd5e1']] as const).map(([k, light, dark]) => (
          <radialGradient key={k} id={`${id}${k}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
      </defs>

      {/* ground */}
      <path d="M0 184 Q90 168 180 180 T360 176 V200 H0Z" fill={`url(#${id}snow)`} />

      {/* star of Bethlehem and its light falling on the manger */}
      <path d="M238 34 L196 150 H292 Z" fill="#fde68a" opacity="0.09" />
      <circle className="xmas-glow" cx="240" cy="30" r="30" fill={`url(#${id}g)`} />
      <path className="xmas-star" fill="#fef9c3"
        d="M240 4 L244 25 L266 30 L244 35 L240 66 L236 35 L214 30 L236 25Z" />

      {/* tree */}
      <rect x="72" y="160" width="16" height="22" rx="2" fill="#78350f" />
      <path d="M80 52 L112 96 H96 L124 132 H106 L136 166 H24 L54 132 H36 L64 96 H48Z" fill={`url(#${id}leaf)`} />
      <path d="M55 120 Q82 134 106 112 M42 152 Q84 170 122 144" fill="none" stroke="#fcd34d" strokeWidth="2" opacity="0.8" />
      {([[80,82,'red'],[66,112,'gold'],[96,116,'snow'],[52,150,'snow'],[82,142,'red'],[112,154,'gold']] as const).map(([x, y, k], n) => (
        <circle key={n} className="xmas-twinkle" cx={x} cy={y} r="6" fill={`url(#${id}${k})`} style={{ animationDelay: `${n * 0.3}s` }} />
      ))}
      <path className="xmas-star" fill="#fde047" d="M80 34 l5 11 12 2 -9 8 2 12 -10-6 -10 6 2-12 -9-8 12-2Z" />

      {/* gift boxes and candy cane */}
      <g>
        <rect x="126" y="158" width="30" height="26" rx="5" fill={`url(#${id}red)`} />
        <path d="M141 158 V184 M126 169 H156" stroke="#fef9c3" strokeWidth="4" />
        <path d="M141 158 q-13 -13 -10 0 M141 158 q13 -13 10 0" fill="none" stroke="#fef9c3" strokeWidth="3" />
        <rect x="14" y="166" width="24" height="20" rx="4" fill={`url(#${id}gold)`} />
        <path d="M26 166 V186" stroke="#b91c1c" strokeWidth="4" />
        <path d="M336 184 V146 a10 10 0 0 0 -20 0" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        <path d="M336 184 V146 a10 10 0 0 0 -20 0" fill="none" stroke="#dc2626" strokeWidth="7" strokeDasharray="6 9" />
      </g>

      {/* stable roof */}
      <path d="M170 104 L240 72 L310 104" fill="none" stroke="#a16207" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M184 100 V180 M296 100 V180" stroke="#854d0e" strokeWidth="6" strokeLinecap="round" />

      {/* glow around the child */}
      <ellipse className="xmas-glow" cx="240" cy="138" rx="66" ry="46" fill={`url(#${id}g)`} />

      {/* baby in swaddling clothes */}
      <g className="xmas-breathe">
        <circle cx="218" cy="134" r="17" fill="none" stroke="#fde047" strokeWidth="2.5" />
        <path d="M226 130 Q250 122 272 138 Q276 146 268 150 H228 Q220 142 226 130Z" fill="#f8fafc" />
        <path d="M240 128 L250 150 M255 129 L264 149" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="219" cy="137" r="11" fill="#a9714b" />
        <path d="M213 136 q3 2.5 6 0 M222 136 q2 2 4 0 M217 143 q3 2 6 0" fill="none" stroke="#3f2313" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* straw and wooden manger */}
      <path d="M204 150 l-8-7 M212 150 l-4-8 M262 150 l7-9 M272 151 l11-5 M236 150 l-3-6 M248 150 l5-6" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M200 148 H280 L268 168 H212Z" fill="#92400e" />
      <path d="M205 156 H275" stroke="#b45309" strokeWidth="2" />
      <path d="M216 166 L202 184 M264 166 L278 184 M214 184 L250 166 M266 184 L230 166" stroke="#78350f" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
};

/** Large scene for the sign-in (front) page. */
export const ChristmasHero = ({ className }: { className?: string }) => (
  <div className={cn('xmas-night relative overflow-hidden rounded-3xl shadow-xl px-3 pt-4 pb-0 text-center print:hidden', className)}>
    <Sky />
    <div className="relative">
      <Greeting className="text-3xl sm:text-5xl" />
      <p className="text-xs sm:text-sm text-emerald-50 mt-1">and a Happy New Year from Rehoboth Clinic &amp; Maternity</p>
      <Scene className="w-full max-h-52 sm:max-h-72 lg:max-h-96 mt-2 [@media(max-height:500px)]:max-h-40" />
    </div>
  </div>
);

/** Slim banner shown on top of every dashboard. */
export const ChristmasBanner = () => (
  <div className="xmas-night relative overflow-hidden rounded-2xl shadow-sm flex items-center gap-2 sm:gap-4 pl-3 pr-1 sm:px-5 print:hidden">
    <Sky />
    <div className="relative flex-1 min-w-0 py-3 text-center sm:text-left">
      <Greeting className="text-xl sm:text-3xl lg:text-4xl" />
      <p className="text-[11px] sm:text-sm text-emerald-50">and a Happy New Year</p>
    </div>
    <Scene className="relative w-28 sm:w-48 lg:w-56 shrink-0 self-end" />
  </div>
);

// Set at sign-in, cleared when the greeting is closed, so it shows once per login.
const GREET_KEY = 'hms.xmasGreet';
export const queueChristmasGreeting = () => { try { sessionStorage.setItem(GREET_KEY, '1'); } catch { /* storage unavailable: skip the pop-up */ } };
export const clearChristmasGreeting = () => { try { sessionStorage.removeItem(GREET_KEY); } catch { /* nothing to clear */ } };

export const ChristmasPopup = ({ name }: { name: string }) => {
  const [open, setOpen] = useState(() => {
    try { return isFestiveSeason() && sessionStorage.getItem(GREET_KEY) === '1'; } catch { return false; }
  });
  const close = () => { clearChristmasGreeting(); setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex overflow-y-auto bg-slate-900/70 p-4 print:hidden" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div role="dialog" aria-modal="true" aria-label="Christmas greeting"
        className="xmas-night relative m-auto w-full max-w-sm md:max-w-md overflow-hidden rounded-3xl p-4 sm:p-6 text-center shadow-2xl">
        <Sky />
        <div className="relative space-y-2">
          <Greeting className="text-3xl sm:text-4xl [@media(max-height:500px)]:text-2xl" />
          <Scene className="w-full max-h-[34dvh] [@media(max-height:500px)]:max-h-[22dvh]" />
          <p className="text-sm sm:text-base text-emerald-50 [@media(max-height:500px)]:text-xs">
            Dear <span className="font-bold break-words">{name}</span>, thank you for caring for our patients this year.
            Wishing you and your family a joyful Christmas and a happy, healthy New Year.
          </p>
          <button autoFocus onClick={close} className="min-h-11 w-full rounded-xl bg-amber-300 px-4 py-2 font-bold text-emerald-950 hover:bg-amber-200">
            Thank you
          </button>
        </div>
      </div>
    </div>
  );
};
