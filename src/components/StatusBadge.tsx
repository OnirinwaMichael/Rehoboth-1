import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { checkSystemHealth } from '../lib/supabase';

/** Says nothing while all is well; warns when the device is offline or the database cannot be reached. */
export const StatusBadge = () => {
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!navigator.onLine) { setProblem('No internet connection'); return; }
      const status = await checkSystemHealth();
      if (active) setProblem(status.database ? null : 'Cannot reach the database');
    };
    const onVisible = () => { if (document.visibilityState === 'visible') check(); };
    check();
    const timer = window.setInterval(onVisible, 60_000);
    window.addEventListener('online', check);
    window.addEventListener('offline', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('online', check);
      window.removeEventListener('offline', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <div role="status" className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 pointer-events-none pb-safe print:hidden">
      {problem && (
        <span className="flex items-center gap-2 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" /> {problem}
        </span>
      )}
    </div>
  );
};
