import { lazy, type ComponentType } from 'react';

const RELOADED = 'hms.chunkReload';

/**
 * React.lazy for a named export. If a chunk fails to load (usually because a new version
 * was deployed while this tab was open), reload once to pick up the new files.
 */
export function lazyNamed<M extends Record<K, ComponentType<any>>, K extends string>(load: () => Promise<M>, name: K) {
  return lazy(async () => {
    try {
      const mod = await load();
      try { sessionStorage.removeItem(RELOADED); } catch { /* storage unavailable */ }
      return { default: mod[name] as M[K] };
    } catch (error) {
      let first = false;
      try { first = !sessionStorage.getItem(RELOADED); sessionStorage.setItem(RELOADED, '1'); } catch { /* storage unavailable */ }
      if (first) { window.location.reload(); return new Promise<never>(() => {}); }
      throw error;
    }
  });
}
