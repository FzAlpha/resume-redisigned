import { useEffect, useRef } from 'react';

import { initScrollAnimations } from '@/lib/animations';
import { initJourney } from '@/lib/journey';
import { motionEnabled, ScrollTrigger } from '@/lib/motion';

/** Attach to a page's root element; wires up every data-* animation inside it. */
export function usePageAnimations<T extends HTMLElement>(key?: string) {
  const ref = useRef<T>(null);

  // The colour journey is not motion (it's colour tied to position), so it runs even under reduced motion.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const stop = initJourney(root, () => window.dispatchEvent(new Event('journeychange')));
    return stop;
  }, [key]);

  useEffect(() => {
    const root = ref.current;
    if (!root || !motionEnabled()) return;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    // Triggers are measured once; if the page grows or shrinks later (lazy sections, images, a hot reload),
    // re-measure, or one-shot reveals lower down fire before they're on screen and look like they never ran.
    let lastHeight = root.offsetHeight;
    let timer: number | undefined;
    const ro = new ResizeObserver(() => {
      const h = root.offsetHeight;
      if (Math.abs(h - lastHeight) < 2) return;
      lastHeight = h;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    ro.observe(root);

    // Split text only after the web fonts are in, or line breaks are measured wrong.
    document.fonts.ready.then(() => {
      if (cancelled) return;
      cleanup = initScrollAnimations(root);
      // Section effects (pins, stacking cards) are created separately; order every
      // trigger by page position so pin spacing is accounted for, then measure.
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    });

    return () => {
      cancelled = true;
      ro.disconnect();
      window.clearTimeout(timer);
      cleanup?.();
    };
  }, [key]);

  return ref;
}
