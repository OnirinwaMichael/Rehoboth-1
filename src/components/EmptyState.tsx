import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * Friendly "nothing here" message. Renders a <p> (not a div) on purpose: several
 * list grids use `[&>p]:col-span-full` so a lone message spans the whole row.
 */
export function EmptyState({ message, className }: { message: string; className?: string }) {
  return (
    <p className={cn('flex flex-col items-center justify-center gap-2 text-center', className)}>
      <Inbox className="w-8 h-8 text-slate-300" strokeWidth={1.5} aria-hidden="true" />
      <span className="text-sm text-slate-400">{message}</span>
    </p>
  );
}
