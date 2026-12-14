import { useLayoutEffect, useRef, useState } from 'react';

import { profile } from '@/content/profile';
import { projects } from '@/content/projects';
import { journeys } from '@/lib/journey';
import { ease, gsap } from '@/lib/motion';
import { finishIntro, markIntroSeen, shouldPlayIntro } from '@/lib/intro';
import { startScroll, stopScroll } from '@/lib/scroll';

/** Never shorter than this (so it reads as a moment, not a flash), never longer than the cap (a slow asset can't trap anyone). */
const MIN_S = 1.7;
const MAX_S = 5;

const INK = '#f2f5f8';
const FIELD = '#0e151d';

// The site's colour journey, lichen → lavender → fog, as the front of the wave that fills the name and the line.
const { lichen, lavender, fog } = journeys;
const GHOST = 'rgb(242 245 248 / 0.13)';
const WAVE = `linear-gradient(90deg, ${INK} 0 36%, ${fog.glow} 43%, ${lavender.glow} 50%, ${lichen.glow} 57%, ${GHOST} 64% 100%)`;
const LINE = `linear-gradient(90deg, ${lichen.glow}, ${lavender.glow}, ${fog.glow})`;

const STAGES = ['Setting the type', 'Mixing lichen', 'Steeping lavender', 'Lifting the fog', 'Ready'];

/** Real work the first screen needs: the fonts, the project covers, and the page's own load event. */
function loadTasks(onDone: () => void) {
  const tasks: Promise<unknown>[] = [
    document.fonts?.ready ?? Promise.resolve(),
    new Promise<void>((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', () => r(), { once: true }))),
    ...projects.map(
      (p) =>
        new Promise<void>((r) => {
          const img = new Image();
          img.onload = img.onerror = () => r();
          img.src = p.poster;
        }),
    ),
  ];
  tasks.forEach((t) => t.then(onDone, onDone));
  return tasks.length;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** Gentle start, no slow tail: the wave arrives at 100 still moving, straight into the full stop. */
const pace = (t: number) => t ** 1.4;

/**
 * First-visit loader. The name is the progress: it sits exactly where the hero's own name is, and a wave of the
 * three journey colours washes through it as the fonts, covers and page load (held to MIN_S, cut off at MAX_S).
 * At 100 the full stop lands and the dark field opens from the line under the name, which is the hero's own
 * hairline. The two names coincide, so the letters never leave: they turn from light to ink as the edge passes.
 */
export function Preloader() {
  const [visible, setVisible] = useState(shouldPlayIntro);
  const root = useRef<HTMLDivElement>(null);
  const nameEl = useRef<HTMLDivElement>(null);
  const lineEl = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    // The static first paint from index.html; the React overlay sits on top of it now, or isn't needed.
    document.documentElement.classList.remove('pre-boot');
    if (!visible) {
      finishIntro(false);
      return;
    }
    const el = root.current!;
    stopScroll();
    document.documentElement.classList.add('is-loading');

    // Lay the loader's name and line over the hero's. Measured from the document's top, so a restored scroll
    // position can't push them off screen. In a window too short to show the hero's hairline, the line goes above the name.
    let seam = window.innerHeight * 0.8;
    const place = () => {
      const h1 = document.querySelector('[data-hero-name]')?.getBoundingClientRect();
      const meta = document.querySelector('[data-hero-meta]')?.getBoundingClientRect();
      if (!h1 || !meta) return;
      Object.assign(nameEl.current!.style, { left: `${h1.left}px`, top: `${h1.top + window.scrollY}px`, width: `${h1.width}px` });
      const hairline = meta.top + window.scrollY;
      seam = hairline <= window.innerHeight - 56 ? hairline : h1.top + window.scrollY - 64;
      Object.assign(lineEl.current!.style, { left: `${meta.left}px`, top: `${seam}px`, width: `${meta.width}px` });
    };
    place();
    window.addEventListener('resize', place);

    let done = 0;
    const total = loadTasks(() => done++);
    const start = performance.now();
    let last = start;
    let real = 0;
    let stage = -1;
    let cancelled = false;

    const ctx = gsap.context(() => {});

    // Wait for the display face (briefly) so the name never rises in the fallback font and then swaps.
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 600))]).then(() => {
      if (cancelled) return;
      place();
      ctx.add(() => {
        gsap.set('[data-pre-name]', { visibility: 'visible' });
        gsap.fromTo('[data-pre-row]', { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: ease.out, stagger: 0.09 });
      });
    });

    ctx.add(() => {
      gsap.fromTo('[data-pre-track]', { scaleX: 0 }, { scaleX: 1, duration: 1, ease: ease.out });
      gsap.fromTo('[data-pre-fade]', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out', delay: 0.15 });

      const open = () => {
        place();
        const gap = { top: seam, bottom: seam + 1 };
        const h = window.innerHeight;
        const cut = () => {
          const t = `${gap.top}px`;
          const b = `${gap.bottom}px`;
          el.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, 0 ${t}, 100% ${t}, 100% ${b}, 0 ${b}, 0 ${t})`;
        };
        gsap
          .timeline({
            onComplete: () => {
              markIntroSeen();
              document.documentElement.classList.remove('is-loading');
              startScroll();
              setVisible(false);
            },
          })
          // The full stop lands: done.
          .fromTo('[data-pre-dot]', { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(2.2)' }, 0)
          .to('[data-pre-fade]', { opacity: 0, duration: 0.25, ease: 'power2.in' }, 0.1)
          // The line runs out to both edges, and the field opens along it.
          .to(lineEl.current, { left: 0, width: window.innerWidth, duration: 0.5, ease: 'power3.inOut' }, 0.1)
          .add(() => finishIntro(true), 0.4)
          .to(gap, { top: 0, bottom: h, duration: 1.05, ease: 'power3.inOut', onUpdate: cut }, 0.38);
      };

      const tick = () => {
        const now = performance.now();
        const dt = (now - last) / 1000;
        last = now;
        const t = (now - start) / 1000;
        // Real loading, smoothed so a burst of finished files glides instead of jumping; the cap forces completion.
        real += ((t >= MAX_S ? 1 : done / total) - real) * (1 - Math.exp(-dt * 9));
        if (real > 0.985) real = 1;
        // Never ahead of the minimum pacing.
        const shown = Math.min(real, pace(clamp01(t / MIN_S)));

        el.style.setProperty('--p', shown.toFixed(4));
        if (counter.current) counter.current.textContent = String(Math.round(shown * 100)).padStart(3, '0');
        const s = shown >= 1 ? STAGES.length - 1 : Math.floor(shown * (STAGES.length - 1));
        if (s !== stage && status.current) {
          stage = s;
          status.current.textContent = STAGES[s];
        }
        if (shown >= 1) {
          gsap.ticker.remove(tick);
          ctx.add(open);
        }
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    });

    return () => {
      cancelled = true;
      window.removeEventListener('resize', place);
      ctx.revert();
      document.documentElement.classList.remove('is-loading');
      startScroll();
    };
  }, [visible]);

  if (!visible) return null;

  // The wave crosses each row as --p goes 0 → 1; the second row trails the first.
  const wave = (from: number, to: number) => ({
    backgroundImage: WAVE,
    backgroundSize: '300% 100%',
    backgroundPosition: `calc(100% - 100% * clamp(0, (var(--p, 0) - ${from}) / ${to - from}, 1)) 0`,
  });

  return (
    <div ref={root} role="presentation" aria-hidden className="pointer-events-auto fixed inset-0 z-[60] overflow-hidden" style={{ background: FIELD, color: INK }}>
      {/* Same type, same line boxes as the hero's h1 (sections/Hero.tsx): keep the two in step or the hand-over shows. */}
      <div ref={nameEl} data-pre-name className="text-display invisible absolute">
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-pre-row className="block">
            <span className="inline-block bg-clip-text -mr-[0.08em] bg-no-repeat pr-[0.08em] align-top text-transparent" style={wave(0, 0.8)}>
              {profile.name.first}
            </span>
          </span>
        </span>
        <span className="block overflow-hidden pb-[0.06em]">
          <span data-pre-row className="block">
            <span className="inline-block bg-clip-text -mr-[0.08em] bg-no-repeat pr-[0.08em] align-top text-transparent" style={wave(0.2, 1)}>
              {profile.name.last}
            </span>
            {/* Outside the clipped text: Chrome paints a transformed child of background-clip:text in the wrong place. */}
            <span data-pre-dot className="inline-block origin-[50%_80%] align-top scale-0 text-signal">
              .
            </span>
          </span>
        </span>
      </div>

      <div ref={lineEl} className="absolute">
        <div data-pre-track className="relative h-px origin-left" style={{ background: GHOST }}>
          <div className="absolute inset-x-0 top-0 h-[2px] origin-left" style={{ background: LINE, transform: 'scaleX(var(--p, 0))' }} />
        </div>
        <div data-pre-fade className="mt-5 flex items-baseline justify-between gap-6 text-label">
          <span ref={status} className="opacity-60">
            {STAGES[0]}
          </span>
          <span ref={counter} className="tabular-nums">
            000
          </span>
        </div>
      </div>
    </div>
  );
}
