import React from 'react';
import { cn } from '../lib/utils';

export const Snowflake = ({ className }: { className?: string }) => (
  <svg viewBox="-10 -10 20 20" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
    {[0, 60, 120].map((r) => <path key={r} d="M0 -9 V9 M-3 -7 L0 -4 L3 -7 M-3 7 L0 4 L3 7" transform={`rotate(${r})`} />)}
  </svg>
);

/* ---------- Winter snow: decorated tree, pines, village and sleigh ---------- */

export const DecoratedTree = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 120 160" aria-hidden="true" className={cn('drop-shadow-md', className)}>
    <rect x="53" y="138" width="14" height="14" fill="#7a5134" />
    {[[60, 14, 26, 56], [60, 36, 36, 86], [60, 60, 46, 116], [60, 86, 54, 144]].map(([x, top, half, base]) => (
      <path key={top} fill="#35a06b" d={`M${x} ${top} L${x + half} ${base} Q${x + half / 2} ${base - 9} ${x} ${base} Q${x - half / 2} ${base - 9} ${x - half} ${base}Z`} />
    ))}
    <path d="M42 54 Q62 66 80 50 M32 84 Q62 102 90 76 M20 114 Q62 138 100 104" fill="none" stroke="#b4231f" strokeWidth="3.5" />
    {[[60, 40], [48, 72], [74, 66], [38, 100], [66, 96], [86, 106], [28, 132], [54, 126], [80, 132], [96, 136]].map(([x, y], i) => (
      <circle key={i} className="xmas-bulb" cx={x} cy={y} r="4.5" fill={['#c62f2a', '#e3b23c', '#f7f3e8'][i % 3]} style={{ animationDelay: `${(i % 4) * 0.35}s` }} />
    ))}
    <path fill="#e3b23c" d="M60 0 l4 10 11 1 -8 7 3 11 -10-6 -10 6 3-11 -8-7 11-1Z" />
    <rect x="18" y="142" width="18" height="16" rx="2" fill="#b4231f" /><path d="M27 142 V158" stroke="#f7e3a1" strokeWidth="3" />
    <rect x="86" y="146" width="14" height="12" rx="2" fill="#e3b23c" /><path d="M93 146 V158" stroke="#b4231f" strokeWidth="3" />
  </svg>
);

const Reindeer = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <ellipse cx="14" cy="16" rx="11" ry="6" />
    <path d="M22 14 L28 6 L34 7 L32 11 L27 11 L25 18Z" />
    <path d="M28 6 l-3-6 M27 3 l-4-1 M29 6 l2-6 M30 3 l4-1 M7 19 l-5 9 M11 21 l-2 9 M19 21 l4 8 M23 18 l8 6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
  </g>
);

export const WinterLand = ({ sleigh = true }: { sleigh?: boolean }) => (
  <div aria-hidden="true" className="relative">
    {sleigh && (
      <svg viewBox="0 0 170 34" className="xmas-sleigh absolute bottom-8 left-0 h-7 sm:h-9 text-[#f4d58a]" fill="currentColor">
        <path d="M4 8 q2 14 14 14 h22 l6-12 h-9 q-3 8-9 6 l-6-10Z M6 28 h40 q6 0 8-6" stroke="currentColor" strokeWidth="2" />
        <circle cx="24" cy="6" r="4.5" /><path d="M46 14 L150 14" stroke="currentColor" strokeWidth="1" fill="none" />
        <Reindeer x={58} /><Reindeer x={94} /><Reindeer x={130} />
      </svg>
    )}
    <svg viewBox="0 0 400 70" preserveAspectRatio="xMidYMax slice" className="block w-full h-12 sm:h-16">
      {[14, 34, 58, 300, 352, 380].map((x, i) => <path key={x} fill={i % 2 ? '#2b7a54' : '#3c946a'} d={`M${x} ${18 + (i % 3) * 7} l13 40 h-26Z`} />)}
      <path fill="#8a4b32" d="M205 56 V40 L222 28 L239 40 V56Z" /><rect x="217" y="44" width="8" height="8" fill="#f2c45c" />
      <path fill="#ffffff" d="M0 70 V52 Q70 36 150 54 T300 50 T400 48 V70Z" />
    </svg>
  </div>
);
