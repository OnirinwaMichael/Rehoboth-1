import React, { useEffect, useRef, useState } from 'react';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/great-vibes/latin-400.css';
import { cn } from '../lib/utils';
import { startCinema, type Scene } from './festiveCinema';

// King James Version.
const VERSES = {
  christmas: { ref: 'Isaiah 9:6', text: 'For unto us a child is born, unto us a son is given.' },
  newyear: { ref: 'Revelation 21:5', text: 'Behold, I make all things new.' },
  blessing: { ref: 'Numbers 6:24', text: 'The Lord bless thee, and keep thee.' },
};

const timeLeft = (year: number) => {
  const ms = new Date(year, 0, 1).getTime() - Date.now();
  if (ms <= 0) return null;
  return `${Math.floor(ms / 864e5)}d ${Math.floor(ms / 36e5) % 24}h ${Math.floor(ms / 6e4) % 60}m ${Math.floor(ms / 1000) % 60}s to ${year}`;
};

/** Full-screen Christmas and New Year opening. `midnight` starts straight at the New Year. */
const CinematicGreeting = ({ name, year, midnight = false, onClose }: { name: string; year: number; midnight?: boolean; onClose: () => void }) => {
  const sky = useRef<HTMLCanvasElement>(null);
  const ink = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [scene, setScene] = useState<Scene>('star');
  const [blessing, setBlessing] = useState(false);
  const [countdown, setCountdown] = useState(() => timeLeft(year));

  useEffect(() => {
    if (!sky.current || !ink.current || !fx.current) return;
    return startCinema(sky.current, ink.current, fx.current, {
      year,
      startAt: midnight ? 9.2 : 0,
      still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onScene: setScene,
      onBlessing: () => setBlessing(true),
    });
  }, [year, midnight]);

  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    button.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); };
    window.addEventListener('keydown', onKey);
    const timer = window.setInterval(() => setCountdown(timeLeft(year)), 1000);
    // The midnight show closes itself so it never stays in the way of work.
    const auto = midnight ? window.setTimeout(() => close.current(), 15000) : undefined;
    return () => { window.removeEventListener('keydown', onKey); window.clearInterval(timer); window.clearTimeout(auto); };
  }, [year, midnight]);

  const verse = blessing ? VERSES.blessing : scene === 'star' ? null : VERSES[scene];

  return (
    <div role="dialog" aria-modal="true" aria-label={`Merry Christmas and Happy New Year ${year}`} className="fixed inset-0 z-[60] bg-[#020a0a] text-[#f6f1df] print:hidden">
      <canvas ref={sky} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <canvas ref={ink} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none opacity-0" />
      <canvas ref={fx} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-5 text-center pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div aria-live="polite" className="min-h-24 flex flex-col justify-end [text-shadow:0_2px_12px_#000]">
          {verse && (
            <figure key={verse.ref} className="xmas-rise">
              {blessing && <p className="text-sm mb-1 break-words">Dear <strong>{name}</strong>, thank you for your service this year.</p>}
              <blockquote className="xmas-serif italic text-lg sm:text-2xl leading-snug">&ldquo;{verse.text}&rdquo;</blockquote>
              <figcaption className="text-xs opacity-80 mt-1">{verse.ref}</figcaption>
            </figure>
          )}
        </div>
        {countdown && <p className="text-xs tabular-nums text-[#f6e3ae] [@media(max-height:500px)]:hidden">{countdown}</p>}
        <button ref={button} onClick={onClose}
          className={cn('min-h-11 min-w-32 rounded-full border border-[#e9c877]/60 px-6 py-2 text-sm font-bold', blessing ? 'bg-[#f4e3b5] text-[#06281a]' : 'bg-[#03140f]/70 text-[#f6e3ae]')}>
          {blessing ? 'Amen' : 'Skip'}
        </button>
      </div>
    </div>
  );
};

export default CinematicGreeting;
