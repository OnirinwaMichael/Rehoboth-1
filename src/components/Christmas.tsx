import React, { useEffect, useState } from 'react';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/great-vibes/latin-400.css';
import { cn } from '../lib/utils';
import { isFestiveSeason } from '../lib/season';
import { FestiveSky, FairyLights } from './FestiveEffects';
import { DecoratedTree, Snowflake, WinterLand } from './FestiveArt';

// King James Version.
const NATIVITY = [
  { ref: 'Isaiah 9:6', text: 'For unto us a child is born, unto us a son is given.' },
  { ref: 'Luke 2:11', text: 'For unto you is born this day in the city of David a Saviour, which is Christ the Lord.' },
  { ref: 'Luke 2:14', text: 'Glory to God in the highest, and on earth peace, good will toward men.' },
  { ref: 'Matthew 2:10', text: 'When they saw the star, they rejoiced with exceeding great joy.' },
];
const BLESSING = {
  ref: 'Numbers 6:24–26',
  text: 'The Lord bless thee, and keep thee: the Lord make his face shine upon thee, and be gracious unto thee: the Lord lift up his countenance upon thee, and give thee peace.',
};
const verseOfTheDay = () => NATIVITY[new Date().getDate() % NATIVITY.length];

// The year being welcomed: next year in December, this year in early January.
const newYear = () => new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0);

const Heading = ({ size }: { size: 'lg' | 'md' | 'sm' }) => (
  <div className="xmas-rise">
    <h2 className={cn('xmas-script xmas-shine', { lg: 'text-4xl sm:text-6xl', md: 'text-4xl', sm: 'text-3xl sm:text-4xl' }[size])}>Merry Christmas</h2>
    <div className="flex items-center justify-center gap-2 text-[#f4e3b5]" aria-hidden="true">
      <span className="h-px w-10 sm:w-16 bg-current opacity-60" /><Snowflake className="h-3 w-3 sm:h-4 sm:w-4" /><span className="h-px w-10 sm:w-16 bg-current opacity-60" />
    </div>
    <p className={cn('xmas-caps xmas-sub', size === 'lg' ? 'text-xs sm:text-base' : 'text-xs sm:text-sm')}>Happy New Year {newYear()}</p>
  </div>
);

const Verse = ({ verse, className }: { verse: { ref: string; text: string }; className?: string }) => (
  <figure className={className}>
    <blockquote className="xmas-serif italic">&ldquo;{verse.text}&rdquo;</blockquote>
    <figcaption className="mt-1 text-xs opacity-80">{verse.ref}</figcaption>
  </figure>
);

/** Panel for the sign-in (front) page. Kept short on phones so staff can sign in quickly. */
export const ChristmasHero = ({ className }: { className?: string }) => (
  <section className={cn('xmas-panel relative overflow-hidden rounded-2xl text-center shadow-xl print:hidden', className)}>
    <FestiveSky fireworks />
    <FairyLights />
    <div className="relative px-3 pt-1 pb-2 sm:pt-20 lg:pt-24 sm:px-6 sm:pb-4 lg:pb-14">
      <Heading size="lg" />
      <Verse verse={NATIVITY[1]} className="xmas-verse xmas-rise xmas-later mx-auto mt-1 sm:mt-4 max-w-sm text-sm sm:text-xl leading-snug" />
      <p className="xmas-verse xmas-rise xmas-latest mt-4 hidden sm:block text-sm">A blessed Christmas and New Year from Rehoboth Clinic &amp; Maternity</p>
    </div>
    {/* The village scene also shows on tall phones, where there is room for it above the sign-in boxes. */}
    <div className="relative hidden sm:block [@media(min-height:50rem)]:block">
      <DecoratedTree className="absolute bottom-1 right-2 z-10 w-12 sm:w-20" />
      <WinterLand />
    </div>
  </section>
);

/** Slim banner on top of every dashboard, with a verse that changes daily. */
export const ChristmasBanner = () => (
  <section className="xmas-panel relative overflow-hidden rounded-2xl shadow-sm print:hidden">
    <FestiveSky />
    <FairyLights />
    <DecoratedTree className="absolute bottom-0 right-1 w-12 sm:w-16" />
    <div className="relative flex flex-col items-center gap-2 px-12 sm:px-20 pt-1 pb-3 text-center lg:flex-row lg:justify-between lg:gap-6">
      <div className="shrink-0"><Heading size="sm" /></div>
      <Verse verse={verseOfTheDay()} className="xmas-verse xmas-rise xmas-later text-sm sm:text-lg leading-snug lg:max-w-xl" />
    </div>
  </section>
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
    <div className="fixed inset-0 z-[60] flex overflow-y-auto bg-slate-950/70 p-4 print:hidden" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div role="dialog" aria-modal="true" aria-label="Christmas greeting"
        className="m-auto w-full max-w-sm md:max-w-md overflow-hidden rounded-2xl bg-[#fbf7ec] text-center shadow-2xl">
        <div className="xmas-panel relative overflow-hidden">
          <FestiveSky fireworks />
          <FairyLights />
          <div className="relative pt-4 pb-3 px-4 [@media(max-height:500px)]:pt-1"><Heading size="md" /></div>
          <div className="[@media(max-height:500px)]:hidden"><WinterLand /></div>
        </div>
        <div className="px-5 py-4 sm:px-8 sm:py-6 text-[#14213d]">
          <p className="mt-2 text-sm break-words">Dear <strong>{name}</strong>,</p>
          <Verse verse={BLESSING} className="xmas-rise xmas-later mt-2 text-lg sm:text-xl leading-snug" />
          <p className="xmas-rise xmas-latest mt-3 text-sm">Thank you for your service this year. We wish you and your family a blessed Christmas and a happy New Year.</p>
          <button autoFocus onClick={close} className="mt-4 min-h-11 w-full rounded-lg bg-[#14213d] px-4 py-2 font-semibold text-[#f4e3b5] hover:bg-[#1f3058]">
            Amen, thank you
          </button>
        </div>
      </div>
    </div>
  );
};
