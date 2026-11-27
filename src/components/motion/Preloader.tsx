import { useLayoutEffect, useRef, useState } from 'react';

import { profile } from '@/content/profile';
import { projects } from '@/content/projects';
import { journeys } from '@/lib/journey';
import { ease, gsap } from '@/lib/motion';
import { finishIntro, markIntroSeen, shouldPlayIntro } from '@/lib/intro';
import { startScroll, stopScroll } from '@/lib/scroll';

/** Never shorter than this (so it reads as a moment, not a flash), never longer than the cap (a slow asset can't trap anyone). */
const MIN_S = 1.8;
const MAX_S = 5;

// The bar fills through the site's own colour journey: lichen → lavender → fog.
const SEGMENTS = [
  { name: 'lichen', color: journeys.lichen.glow },
  { name: 'lavender', color: journeys.lavender.glow },
  { name: 'fog', color: journeys.fog.glow },
] as const;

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

/**
 * First-visit loader. The counter follows real loading (fonts, covers, page load), held to at least MIN_S and
 * cut off at MAX_S. The name rises letter by letter while a three-colour bar fills; at 100 the content slides
 * away, the bar stretches into a seam across the screen and the two halves part to reveal the hero, which
 * starts its own entrance while they're still moving.
 */
export function Preloader() {
  const [visible, setVisible] = useState(shouldPlayIntro);
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);

  useLayoutEffect(() => {
    // The static first paint from index.html; the React overlay sits on top of it now, or isn't needed.
    document.documentElement.classList.remove('pre-boot');
    if (!visible) {
      finishIntro();
      return;
    }
    const el = root.current!;
    stopScroll();
    document.documentElement.classList.add('is-loading');

    let done = 0;
    const total = loadTasks(() => done++);
    const start = performance.now();
    let shown = 0;
    let stage = -1;
    let leaving = false;

    const ctx = gsap.context(() => {
      // Entrance: name letters rise, the frame fades in.
      gsap.fromTo('[data-pre-char]', { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: ease.out, stagger: 0.025, delay: 0.1 });
      gsap.fromTo('[data-pre-fade]', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.8, ease: ease.out, stagger: 0.08, delay: 0.25 });

      const exit = () => {
        leaving = true;
        gsap.ticker.remove(tick);
        gsap
          .timeline({
            onComplete: () => {
              markIntroSeen();
              document.documentElement.classList.remove('is-loading');
              startScroll();
              setVisible(false);
            },
          })
          .to('[data-pre-char]', { yPercent: -115, duration: 0.6, ease: ease.inOut, stagger: 0.012 }, 0.15)
          .to('[data-pre-fade]', { opacity: 0, y: -8, duration: 0.45, ease: 'power2.in', stagger: 0.04 }, 0.15)
          .to(counter.current, { yPercent: -110, duration: 0.6, ease: ease.inOut }, 0.2)
          // The bar becomes a seam across the whole screen…
          .to('[data-pre-bar]', { scaleX: 40, duration: 0.7, ease: ease.inOut }, 0.35)
          // …and the screen opens along it.
          .add(() => finishIntro(), 0.95)
          .to('[data-pre-half="top"]', { yPercent: -100, duration: 1, ease: ease.inOut }, 0.85)
          .to('[data-pre-half="bottom"]', { yPercent: 100, duration: 1, ease: ease.inOut }, 0.85)
          .to('[data-pre-bar]', { opacity: 0, duration: 0.3 }, 0.95);
      };

      const tick = () => {
        if (leaving) return;
        const t = (performance.now() - start) / 1000;
        // Can't run ahead of real loading, or ahead of the minimum pacing; the cap forces completion.
        const real = done / total;
        const paced = Math.min(1, t / MIN_S);
        const target = t >= MAX_S ? 1 : Math.min(real, paced);
        shown += (target - shown) * 0.12;
        if (target === 1 && shown > 0.995) shown = 1;

        const pct = Math.round(shown * 100);
        if (counter.current) counter.current.textContent = String(pct).padStart(3, '0');
        fills.current.forEach((f, i) => {
          if (f) f.style.transform = `scaleX(${Math.min(1, Math.max(0, shown * SEGMENTS.length - i))})`;
        });
        const s = shown >= 1 ? STAGES.length - 1 : Math.min(STAGES.length - 2, Math.floor(shown * (STAGES.length - 1)));
        if (s !== stage && status.current) {
          stage = s;
          status.current.textContent = STAGES[s];
        }
        if (shown >= 1) {
          leaving = true;
          gsap.delayedCall(0.25, exit);
        }
      };
      gsap.ticker.add(tick);
    }, el);

    return () => {
      ctx.revert();
      document.documentElement.classList.remove('is-loading');
      startScroll();
    };
  }, [visible]);

  if (!visible) return null;

  const name = `${profile.name.first} ${profile.name.last}`;

  return (
    <div ref={root} role="presentation" aria-hidden className="pointer-events-auto fixed inset-0 z-[60] text-[#f2f5f8]">
      {/* The two halves that part on exit. */}
      <div data-pre-half="top" className="absolute inset-x-0 top-0 h-1/2 bg-[#0e151d]" />
      <div data-pre-half="bottom" className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0e151d]" />

      <div className="relative flex h-full flex-col justify-between p-[var(--gutter)]">
        <div className="flex items-start justify-between gap-6 text-label text-[#f2f5f8]/55">
          <span data-pre-fade>HB / {profile.handle}</span>
          <span data-pre-fade className="hidden sm:inline">
            {profile.role}
          </span>
          <span data-pre-fade className="text-right">
            <span ref={status}>{STAGES[0]}</span>
            <span className="loader-caret ml-1 inline-block text-signal">_</span>
          </span>
        </div>

        {/* The name sits just above the screen's midline; the bar sits on it, where the halves will part. */}
        <div className="pointer-events-none absolute inset-x-[var(--gutter)] bottom-1/2 mb-[clamp(1.25rem,3.5vw,2.5rem)]">
          <p className="text-center font-display text-[clamp(2.75rem,9vw,8.5rem)] leading-[0.95] font-[340] tracking-[-0.035em]">
            {name.split(' ').map((word, w) => (
              <span key={w} className="block overflow-hidden pb-[0.1em]">
                {[...word].map((c, i) => (
                  <span key={i} data-pre-char className="inline-block">
                    {c}
                  </span>
                ))}
                {w === 1 && (
                  <span data-pre-char className="inline-block text-signal">
                    .
                  </span>
                )}
              </span>
            ))}
          </p>
        </div>

        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
          {/* Progress: three journey colours, filled in order; on exit it stretches into the seam. */}
          <div data-pre-bar className="flex w-[min(18rem,60vw)] gap-1.5">
            {SEGMENTS.map((s, i) => (
              <span key={s.name} className="relative h-[2px] flex-1 overflow-hidden bg-[#f2f5f8]/12">
                <span
                  ref={(n) => {
                    fills.current[i] = n;
                  }}
                  className="absolute inset-0 origin-left"
                  style={{ background: s.color, transform: 'scaleX(0)' }}
                />
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-end justify-between gap-6">
          <span data-pre-fade className="max-w-[22ch] font-mono text-xs leading-relaxed text-[#f2f5f8]/45">
            {profile.tagline.lead} {profile.tagline.emphasis}
          </span>
          <span className="overflow-hidden">
            <span
              ref={counter}
              className="block font-mono text-[clamp(2.5rem,7vw,5.5rem)] leading-none font-light tabular-nums"
            >
              000
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
