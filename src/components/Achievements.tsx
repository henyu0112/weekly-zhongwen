'use client';

import {
  BookOpenCheck,
  Flame,
  Gamepad2,
  ListChecks,
  Medal,
  ScrollText,
  ShoppingBag,
  Star,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { ACHIEVEMENTS, GROUPS, TIER_NAME, tierKey, type AchievementDef, type Tier } from '@/data/achievements';
import { formatDate, loc, useT } from '@/lib/i18n';
import { localDay, useProfile } from '@/lib/profile';
import { metrics, targetOf } from '@/lib/progress';

const ICON: Record<string, LucideIcon> = {
  words: BookOpenCheck,
  idioms: ScrollText,
  mastered: Target,
  games: Gamepad2,
  threeStars: Star,
  allGames: Trophy,
  streak: Flame,
  quests: ListChecks,
  items: ShoppingBag,
  launcher: Target,
};

const TIER_STYLE: Record<Tier, { badge: string; medal: string }> = {
  bronze: { badge: 'from-amber-600 to-amber-800 text-white', medal: 'text-amber-700 dark:text-amber-500' },
  silver: { badge: 'from-slate-300 to-slate-500 text-slate-900', medal: 'text-slate-500 dark:text-slate-300' },
  gold: { badge: 'from-yellow-300 to-amber-500 text-amber-950', medal: 'text-yellow-500 dark:text-yellow-300' },
};

function AchievementCard({ def, value }: { def: AchievementDef; value: number }) {
  const { t, locale } = useT();
  const { achievements } = useProfile();
  const Icon = ICON[def.id] ?? Trophy;
  const unlockedAt = (tier: Tier) => achievements[tierKey(def.id, tier)];
  const best = [...def.tiers].reverse().find((x) => unlockedAt(x.tier));
  const next = def.tiers.find((x) => !unlockedAt(x.tier));
  const goal = targetOf(next ?? def.tiers[def.tiers.length - 1]);
  const shown = Math.min(value, goal);
  const bestDate = best && localDay(new Date(unlockedAt(best.tier)));

  return (
    <li className="flex gap-3 rounded-2xl border border-line p-3">
      <span
        aria-hidden
        className={`grid size-12 shrink-0 place-items-center rounded-2xl ${
          best ? `bg-gradient-to-br shadow ${TIER_STYLE[best.tier].badge}` : 'bg-soft text-muted'
        }`}
      >
        <Icon className="size-6" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-extrabold leading-tight">{loc(def.title, locale)}</h4>
          <ul className="flex shrink-0 gap-0.5">
            {def.tiers.map((x) => {
              const at = unlockedAt(x.tier);
              const label = `${loc(TIER_NAME[x.tier], locale)}: ${
                at ? formatDate(localDay(new Date(at)), locale) : t('ach.locked')
              }`;
              return (
                <li key={x.tier} title={label}>
                  <Medal
                    role="img"
                    aria-label={label}
                    className={`size-5 ${at ? TIER_STYLE[x.tier].medal : 'text-line'}`}
                    strokeWidth={2.2}
                  />
                </li>
              );
            })}
          </ul>
        </div>
        <p className="text-sm text-muted">{loc(def.goal, locale).replace('{n}', String(goal))}</p>
        {next ? (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-soft">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((shown / Math.max(1, goal)) * 100)}%` }} />
            </div>
            <span className="text-xs font-extrabold tabular-nums text-muted">
              {shown}/{goal}
            </span>
          </div>
        ) : (
          <p className="mt-1 text-xs font-extrabold text-good">{t('ach.complete')}</p>
        )}
        {bestDate && best && (
          <p className="mt-1 text-xs font-bold text-muted">
            {loc(TIER_NAME[best.tier], locale)} · {formatDate(bestDate, locale)}
          </p>
        )}
      </div>
    </li>
  );
}

/** Every achievement with its medals and progress to the next tier. */
export function Achievements() {
  const { t, locale } = useT();
  const p = useProfile();
  const values = metrics(p);
  const total = ACHIEVEMENTS.reduce((n, a) => n + a.tiers.length, 0);
  const unlocked = ACHIEVEMENTS.reduce(
    (n, a) => n + a.tiers.filter((x) => p.achievements[tierKey(a.id, x.tier)]).length,
    0,
  );

  return (
    <div id="achievements" className="scroll-mt-24 space-y-4">
      <p className="text-sm font-bold text-muted">{t('ach.unlocked', { n: unlocked, total })}</p>
      {GROUPS.map((g) => (
        <section key={g.id} aria-label={loc(g.name, locale)}>
          <h3 className="mb-2 text-sm font-extrabold text-brand">{loc(g.name, locale)}</h3>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {ACHIEVEMENTS.filter((a) => a.group === g.id).map((a) => (
              <AchievementCard key={a.id} def={a} value={values[a.metric]} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
