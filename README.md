# Hritabrata Bardhan — portfolio (v3)

Minimal, typography-led portfolio with a deliberate motion layer.
Design system: [`DESIGN.md`](DESIGN.md) · roadmap & decisions: [`REDESIGN_PLAN.md`](REDESIGN_PLAN.md).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # refreshes activity data, type-checks, builds dist/
npm run preview    # serve the build
```

Other scripts:

| Script | What it does |
|---|---|
| `npm run activity` | Re-fetch GitHub + LeetCode stats into `src/content/activity.json` (also runs before every build; keeps the old snapshot if offline) |
| `npm run og` | Re-render the social share card `public/og.png` |

## Editing content

All text lives in `src/content/`:

| File | Contents |
|---|---|
| `profile.ts` | Name, role, tagline, statement, education, stats |
| `projects.ts` | Projects, checked against each repo. `summary` leads, `highlights` list what's in the code on the case-study page, `href` is the repo or live site (`null` for private client work). `poster`/`cover` are images in `public/images/work/`: drawn from each repo's real contents by `node scripts/make-covers.mjs`, except `velvane.webp`, a screenshot of the live showcase |
| `skills.ts` | Skill groups (feeds the stack list, marquee, CV and ⌘K) |
| `contact.ts` | Email and social links |
| `quips.ts` | The few playful lines (hero greeting, contact line, footer, toasts, 404) |
| `commands.ts` | ⌘K terminal commands and easter eggs |

## Structure

```
src/
  content/                 all copy + activity snapshot
  sections/                home-page sections, in order: Hero, Interlude, SelectedWork, About, Interlude, Stack + Activity, Contact
  pages/                   Home, Work (/work/:slug, lazy), NotFound
  components/ui/           shadcn/ui primitives (hand-copied, styled to DESIGN.md)
  components/site/         Nav, Footer, CV sheet, ⌘K palette, mobile menu, contribution grid…
  components/motion/       Lenis, preloader, route curtain, scroll progress, page-animation hook
  components/interaction/  cursor, magnetic, marquee, tilt cover, work showcase, hero background wrapper, Lottie tick
  lib/                     motion tokens, scroll helpers, animation engine, colour journey, contexts
scripts/                   fetch-activity.mjs, og-image.mjs, make-covers.mjs
```

### Animations

Scroll animations are declarative — add a data attribute and `src/lib/animations.ts` handles it:

| Attribute | Effect |
|---|---|
| `data-split` | headline words rise from a line mask |
| `data-chars` | letters start scattered and assemble (scrubbed) |
| `data-scrub-words` | paragraph lights up word by word (scrubbed) |
| `data-fill` + `.text-fill` | outline text fills with ink (scrubbed) |
| `data-scrub-x="-20"` | slides horizontally with the scroll |
| `data-speed="1.1"` | parallax depth |
| `data-skew` | leans with scroll velocity |
| `data-clip-reveal` | frame opens from an inset clip while zooming out |
| `data-expand` | section grows from a rounded card to full bleed |
| `data-stagger` · `data-count="N"` · `data-scramble` · `data-parallax` · `data-grow` | fade-up lists · count-up · label decode · image drift · bar grow |

### Colour journey

The background changes colour as you scroll (`src/lib/journey.ts`). Give a section `data-journey="lichen|lavender|fog"`
and the page blends into that palette as the section arrives; palettes live in `journeys` (light only; there is no dark mode). Every
token is mixed from five base colours, so the whole UI follows. The hero is lichen, Selected work and About are lavender, Stack, Activity and Contact are fog.
Before each colour change a **ribbon interlude** (`sections/Interlude.tsx`) pins and draws a twisting ribbon across the full
width as you scroll (canvas): one smooth curve with a knot looping above it, tapered ends, lit front and darker back faces, in the
section's accent colour, with a hex counter running 0x00 → 0xFF (left to right before lavender, right to left before blue). It has no palette of its own, so the new colour only arrives once it releases. It paints incrementally into an offscreen buffer (only the slices uncovered since the last frame), and on touch-only devices `components/motion/SmoothScroll.tsx` turns on ScrollTrigger's `normalizeScroll` so a fast fling can't race past a pin and snap back.
Behind everything, `components/site/Atmosphere.tsx` draws a slow glow in the palette's `--glow`.

Type: **Fraunces** (variable, optical sizing) for display and headings, with italic Fraunces in the section's accent colour for
emphasis; **Geist** for text; **Geist Mono** for labels.

Hero: the background is React Bits' **Antigravity** (vendored in `src/vendor/react-bits/`, MIT + Commons Clause,
configured in `components/interaction/HeroField.tsx`): particles gather into a circle around the cursor as it
approaches and settle back when it leaves; click to burst. The tagline types itself out with a caret
(`components/motion/TypedText.tsx`), then hands over to React Bits' **Tech Text** (`components/interaction/TechTagline.tsx`):
hover a letter for its dashed outline and type metrics, drag or flick it and it springs back (desktop, where the line fits on one line).

Selected work (`components/interaction/WorkShowcase.tsx`): on laptops and desktops (768px and up) React Bits' **Accordion Gallery** — hover a panel to open it, click the open one for the case study; on phones React Bits' **Circular Carousel** — swipe the ring, tap the front card. The open project's details sit underneath. Both are vendored in `src/vendor/react-bits/` and load only on the layout that uses them.

Section-level effects: stacking cards (`sections/Stack.tsx`), hero exit (`sections/Hero.tsx`). Everything is skipped under `prefers-reduced-motion` — if you see no motion at all,
check Windows Settings → Accessibility → Visual effects → **Animation effects** (off = reduced motion).
Add `?intro` to the URL to replay the preloader.

The preloader (`components/motion/Preloader.tsx`, first visit per session, home page only) tracks real loading — fonts,
the project covers and the page's `load` event — held to at least 1.7 s and cut off at 5 s. The name is the progress:
it sits exactly where the hero's name is, and a lichen → lavender → fog wave washes through it as things load. At 100 the
full stop lands and the dark field opens from the line under the name (the hero's own hairline), so the letters turn from
light to ink in place. The loader's name must keep the same type and line boxes as the `h1` in `sections/Hero.tsx`. An inline script in `index.html` paints the dark field (`html.pre-boot`) before any JS loads, so
the page never flashes first; keep its check in step with `shouldPlayIntro` in `lib/intro.ts`.

### Page transitions

`components/motion/RouteTransition.tsx` — a different one per kind of move:
**morph** (work list → case study; the title flies into the heading, View Transitions API) ·
**slide** (case study → next) · **curtain** (back to the work list) · **columns** (logo / section links from a case study) ·
**zoom** (⌘K jumps, 404). View-Transition styles fall back to the curtain where unsupported.

### Liquid glass

`src/vendor/liquid-glass/` is [nordify/css-liquid-glass](https://github.com/nordify/css-liquid-glass) (MIT), vendored
unmodified and wrapped by `components/interaction/useLiquidGlass.ts`. Used on the nav pill.
Chromium refracts; Safari/Firefox get frosted glass. Never put `transform`, `opacity`, `filter`, `isolation`,
`will-change` or `overflow:hidden` on a glass element or its ancestors.

## Libraries

GSAP + ScrollTrigger · Lenis · SplitType · Baffle · Ukiyo · Motion · @use-gesture · Atropos · cmdk ·
css-liquid-glass (vendored) · React Bits Antigravity, Tech Text, Accordion Gallery + Circular Carousel (vendored) · View Transitions API · lottie-web · tsParticles confetti · shadcn/ui (Radix) · Tailwind v4 · React 19 · Vite 8.
Patterns adapted from Magic UI (marquee, border beam), React Bits (cursor, magnet) and Aceternity (card spotlight).

## Deploy (Vercel)

The repo is ready for Vercel's Git integration — no settings to fill in:

1. On vercel.com: **Add New → Project → Import** `FzAlpha/resume-redisigned`.
2. Leave everything as detected (it reads `vercel.json`: Vite, `npm ci`, `npm run build`, output `dist`, Node ≥ 22.12) and press **Deploy**.

After that, every push to `main` deploys to production automatically, and every other branch or pull request gets its own
preview URL. Each build also refreshes the GitHub/LeetCode numbers (`prebuild`; keeps the last snapshot if those sites are down).

`vercel.json` also rewrites page URLs (e.g. `/work/novashell`) to `index.html` for client-side routing, caches built assets
for a year, and sets basic security headers. After choosing a domain, make the `og:image` URLs in `index.html` absolute.

## History

The previous cinematic WebGL version is tagged `v2-cinematic`. Its Blender scenes, raw models and rendered films
are archived outside the repo in `../resume-archive-cinematic/`.
