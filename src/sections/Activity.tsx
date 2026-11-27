import { ArrowUpRight } from 'lucide-react';

import { ContributionGrid } from '@/components/site/ContributionGrid';
import { activity } from '@/content/profile';

const difficulties = [
  { key: 'easy', label: 'Easy' },
  { key: 'medium', label: 'Medium' },
  { key: 'hard', label: 'Hard' },
] as const;

/** The second half of the Stack chapter: GitHub and LeetCode heatmaps + LeetCode solved by difficulty (Tremor-style BarList). */
export function Activity() {
  const { github, leetcode } = activity;
  if (!github && !leetcode) return null;
  const max = leetcode ? Math.max(leetcode.easy, leetcode.medium, leetcode.hard) : 1;
  const submissions = leetcode?.days?.reduce((sum, d) => sum + d.count, 0) ?? 0;

  return (
    <section id="activity" data-journey="fog" className="container-x scroll-mt-28 pb-[clamp(6rem,14vw,12rem)]">
      <div className="flex flex-col gap-2 md:flex-row md:items-baseline md:justify-between">
        <h2 className="text-h2">
          Practice, <em className="serif">in public.</em>
        </h2>
        <p className="text-label text-muted-foreground">Snapshot · {activity.fetchedAt}</p>
      </div>

      <div data-stagger className="mt-[clamp(2rem,4vw,3rem)] grid gap-12 lg:grid-cols-12 lg:gap-6">
        {github && (
          <div className="min-w-0 lg:col-span-8">
            <div className="flex items-baseline justify-between border-t pt-4">
              <h3 className="text-label text-muted-foreground">GitHub · last 12 months</h3>
              <a
                href={`https://github.com/${github.user}`}
                target="_blank"
                rel="noreferrer"
                className="-my-3 inline-flex items-center gap-1 py-3 font-mono text-xs text-muted-foreground transition-colors hover:text-signal"
              >
                @{github.user} <ArrowUpRight className="size-3" />
              </a>
            </div>
            <p className="mt-6 font-mono text-[clamp(2rem,4vw,3rem)] leading-none font-light tabular-nums">
              <span data-count={github.total}>{github.total}</span>
              <span className="ml-3 align-middle font-sans text-sm text-muted-foreground">contributions</span>
            </p>
            <div className="mt-8">
              <ContributionGrid days={github.days} />
            </div>
          </div>
        )}

        {leetcode?.days && (
          <div className="min-w-0 lg:col-span-8">
            <div className="flex items-baseline justify-between border-t pt-4">
              <h3 className="text-label text-muted-foreground">LeetCode · last 12 months</h3>
              <a
                href={`https://leetcode.com/u/${leetcode.user}/`}
                target="_blank"
                rel="noreferrer"
                className="-my-3 inline-flex items-center gap-1 py-3 font-mono text-xs text-muted-foreground transition-colors hover:text-signal"
              >
                {leetcode.user} <ArrowUpRight className="size-3" />
              </a>
            </div>
            <p className="mt-6 font-mono text-[clamp(2rem,4vw,3rem)] leading-none font-light tabular-nums">
              <span data-count={submissions}>{submissions}</span>
              <span className="ml-3 align-middle font-sans text-sm text-muted-foreground">
                submissions · {leetcode.activeDays} active days · best streak {leetcode.streak}
              </span>
            </p>
            <div className="mt-8">
              <ContributionGrid days={leetcode.days} source="LeetCode" unit="submission" />
            </div>
          </div>
        )}

        {leetcode && (
          <div className="lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
            <div className="flex items-baseline justify-between border-t pt-4">
              <h3 className="text-label text-muted-foreground">LeetCode · solved</h3>
              <a
                href={`https://leetcode.com/u/${leetcode.user}/`}
                target="_blank"
                rel="noreferrer"
                className="-my-3 inline-flex items-center gap-1 py-3 font-mono text-xs text-muted-foreground transition-colors hover:text-signal"
              >
                {leetcode.user} <ArrowUpRight className="size-3" />
              </a>
            </div>
            <p className="mt-6 font-mono text-[clamp(2rem,4vw,3rem)] leading-none font-light tabular-nums">
              <span data-count={leetcode.solved}>{leetcode.solved}</span>
              <span className="ml-3 align-middle font-sans text-sm text-muted-foreground">problems</span>
            </p>
            <ul className="mt-8 flex flex-col gap-3" aria-label="Solved by difficulty">
              {difficulties.map(({ key, label }) => {
                const n = leetcode[key];
                return (
                  <li key={key} className="relative flex h-9 items-center justify-between px-3 text-sm">
                    <span
                      data-grow
                      aria-hidden
                      className={`absolute inset-y-0 left-0 rounded-sm ${key === 'hard' ? 'bg-signal/20' : 'bg-foreground/[0.07]'}`}
                      style={{ width: `${(n / max) * 100}%` }}
                    />
                    <span className="relative">{label}</span>
                    <span className="relative font-mono tabular-nums">{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
