import React, { Suspense, useEffect, useState } from 'react';
import { lazyNamed } from '../lib/lazyNamed';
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
    <FairyLights still />
    <DecoratedTree className="absolute bottom-0 right-1 w-12 sm:w-16" />
    <div className="relative flex flex-col items-center gap-2 px-12 sm:px-20 pt-1 pb-3 text-center lg:flex-row lg:justify-between lg:gap-6">
      <div className="shrink-0 [&_.xmas-shine]:[animation-iteration-count:1]"><Heading size="sm" /></div>
      <Verse verse={verseOfTheDay()} className="xmas-verse xmas-rise xmas-later text-sm sm:text-lg leading-snug lg:max-w-xl" />
    </div>
  </section>
);

// Set at sign-in, cleared when the greeting is closed, so it shows once per login.
const GREET_KEY = 'hms.xmasGreet';
export const queueChristmasGreeting = () => { try { sessionStorage.setItem(GREET_KEY, '1'); } catch { /* storage unavailable: skip the pop-up */ } };
export const clearChristmasGreeting = () => { try { sessionStorage.removeItem(GREET_KEY); } catch { /* nothing to clear */ } };

// Loaded only when it is about to play.
const CinematicGreeting = lazyNamed(() => import('./CinematicGreeting'), 'default');
const MIDNIGHT_SEEN = 'hms.newYearSeen';

/** Plays once after each sign-in, and again when the clock strikes midnight on 31 December. */
export const ChristmasPopup = ({ name }: { name: string }) => {
  const [mode, setMode] = useState<'login' | 'midnight' | null>(() => {
    try { return isFestiveSeason() && sessionStorage.getItem(GREET_KEY) === '1' ? 'login' : null; } catch { return null; }
  });
  const close = () => { clearChristmasGreeting(); setMode(null); };

  useEffect(() => {
    if (new Date().getMonth() !== 11) return; // only December is waiting for midnight
    const year = new Date().getFullYear() + 1;
    const midnight = new Date(year, 0, 1).getTime();
    // Checked against the clock, because a sleeping device delays long timers.
    const timer = window.setInterval(() => {
      const past = Date.now() - midnight;
      if (past < 0) return;
      window.clearInterval(timer);
      try { if (localStorage.getItem(MIDNIGHT_SEEN) === String(year)) return; localStorage.setItem(MIDNIGHT_SEEN, String(year)); } catch { /* storage unavailable: play it anyway */ }
      if (past < 5 * 60_000) setMode('midnight');
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!mode) return null;
  return (
    <Suspense fallback={null}>
      <CinematicGreeting name={name} year={newYear()} midnight={mode === 'midnight'} onClose={close} />
    </Suspense>
  );
};
