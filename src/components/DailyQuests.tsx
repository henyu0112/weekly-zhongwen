'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CircleCheckBig,
  Coins,
  Flame,
  Gamepad2,
  Gift,
  Puzzle,
  Shuffle,
  Sparkles,
  Star,
  Target,
  ThumbsUp,
  Volume2,
  type LucideIcon,
} from 'lucide-react';
import { STREAK_BONUS, type QuestKind, type QuestMetric } from '@/data/quests';
import { loc, useT } from '@/lib/i18n';
import { useProfile } from '@/lib/profile';
import { claimChest, claimQuest, rerollQuest } from '@/lib/progress';
import { chestState, currentStreak, nextStreakBonus, questRows, type QuestRow } from '@/lib/quests';

const METRIC_ICON: Record<QuestMetric, LucideIcon> = {
  play: Gamepad2,
  distinctGames: Gamepad2,
  correct: CircleCheckBig,
  newWords: Sparkles,
  listen: Volume2,
  mastered: Target,
  threeStars: Star,
  noMistakes: ThumbsUp,
  gameCorrect: CircleCheckBig,
  gameWords: Puzzle,
  gameStars: Star,
};

const KIND_STYLE: Record<QuestKind, string> = {
  easy: 'from-emerald-400 to-teal-600',
  learn: 'from-sky-400 to-blue-600',
  challenge: 'from-amber-400 to-orange-600',
};

const CONFETTI = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#a78bfa', '#facc15', '#38bdf8'];

function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {CONFETTI.map((color, i) => (
        <span
          key={i}
          className="confetti"
          style={{ background: color, '--a': `${i * 45}deg`, '--d': `${(i % 3) * 0.05}s` } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className="h-2.5 flex-1 overflow-hidden rounded-full bg-soft"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-brand transition-[width] duration-700"
        style={{ width: `${Math.round((value / Math.max(1, max)) * 100)}%` }}
      />
    </div>
  );
}

const CLAIM =
  'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-amber-400 px-4 text-sm font-black text-slate-900 shadow transition hover:bg-amber-300 active:scale-95';

/** Claim button, or a tick once claimed. Bursts when pressed. */
function Claim({ claimed, coins, onClaim, name }: { claimed: boolean; coins: number; onClaim: () => void; name: string }) {
  const { t } = useT();
  const [burst, setBurst] = useState(false);
  return (
    <span className="relative inline-flex shrink-0">
      {claimed ? (
        <span className="inline-flex min-h-10 items-center gap-1 px-2 text-sm font-extrabold text-good">
          <Check className="size-4" aria-hidden strokeWidth={3} /> {t('quest.claimed')}
        </span>
      ) : (
        <button
          type="button"
          aria-label={`${t('quest.claim')} +${coins}: ${name}`}
          onClick={() => {
            setBurst(true);
            onClaim();
          }}
          className={CLAIM}
        >
          {t('quest.claim')} +{coins} <Coins className="size-4" aria-hidden />
        </button>
      )}
      {burst && <Burst />}
    </span>
  );
}

function QuestCard({ row, canReroll }: { row: QuestRow; canReroll: boolean }) {
  const { t, locale } = useT();
  const { def, item, done, coins } = row;
  const Icon = METRIC_ICON[def.metric];
  const text = loc(def.text, locale);
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
        row.claimable ? 'border-amber-400 bg-amber-400/10' : 'border-line bg-surface'
      }`}
    >
      <span
        aria-hidden
        className={`grid size-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white ${KIND_STYLE[def.kind]}`}
      >
        <Icon className="size-6" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-muted">{t(`quest.kind.${def.kind}`)}</p>
        <p className="font-extrabold leading-snug">{text}</p>
        <div className="mt-1.5 flex items-center gap-2">
          <Bar value={item.progress} max={def.target} label={text} />
          <span className="text-xs font-extrabold tabular-nums text-muted">
            {item.progress}/{def.target}
          </span>
        </div>
      </div>
      {done ? (
        <Claim claimed={item.claimed} coins={coins} name={text} onClaim={() => claimQuest(def.id)} />
      ) : (
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Link
            href={def.href}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-bold hover:bg-soft"
          >
            {t('quest.go')}
            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
              +{coins} <Coins className="size-3.5" aria-hidden />
            </span>
          </Link>
          {canReroll && (
            <button
              type="button"
              title={t('quest.rerollHint')}
              aria-label={`${t('quest.rerollHint')}: ${text}`}
              onClick={() => rerollQuest(def.id)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-bold text-muted hover:bg-soft hover:text-fg"
            >
              <Shuffle className="size-3.5" aria-hidden /> {t('quest.reroll')}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Today's three quests and the bonus chest. `compact` leaves out swapping (home page). */
export function QuestList({ compact = false }: { compact?: boolean }) {
  const { t } = useT();
  const p = useProfile();
  const rows = questRows(p);
  const chest = chestState(p);

  // Quests are picked in the browser, just after the page loads.
  if (rows.length === 0) {
    return (
      <div aria-hidden className="space-y-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[5.25rem] animate-pulse rounded-2xl bg-soft" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <ul className="space-y-2.5">
        {rows.map((row) => (
          <QuestCard key={row.def.kind} row={row} canReroll={!compact && !p.daily?.rerolled} />
        ))}
      </ul>
      <div
        className={`flex items-center gap-3 rounded-2xl border border-dashed p-3 ${
          chest.claimable ? 'border-amber-400 bg-amber-400/10' : 'border-line'
        }`}
      >
        <span
          aria-hidden
          className={`grid size-11 shrink-0 place-items-center rounded-2xl ${
            chest.done === chest.total ? 'bg-amber-400 text-slate-900' : 'bg-soft text-muted'
          }`}
        >
          <Gift className="size-6" strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">{t('quest.chest')}</p>
          <div className="mt-1.5 flex items-center gap-2">
            <Bar value={chest.done} max={chest.total} label={t('quest.chest')} />
            <span className="text-xs font-extrabold tabular-nums text-muted">
              {chest.done}/{chest.total}
            </span>
          </div>
        </div>
        {chest.claimable || chest.claimed ? (
          <Claim claimed={chest.claimed} coins={chest.coins} name={t('quest.chest')} onClaim={claimChest} />
        ) : (
          <span className="inline-flex items-center gap-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
            +{chest.coins} <Coins className="size-3.5" aria-hidden />
          </span>
        )}
      </div>
      {!compact && p.daily?.rerolled && <p className="text-right text-xs font-bold text-muted">{t('quest.noReroll')}</p>}
    </div>
  );
}

/** The flame banner with the bonuses at 3, 7 and 30 days. */
export function StreakBanner() {
  const { t } = useT();
  const p = useProfile();
  const { days, today } = currentStreak(p);
  const next = nextStreakBonus(days);
  return (
    <section className="rounded-3xl bg-gradient-to-br from-orange-500 to-rose-600 p-5 text-white shadow-lg">
      <div className="flex items-center gap-4">
        <Flame className={`size-14 shrink-0 ${days > 0 ? 'fill-amber-300 text-amber-200' : 'text-white/60'}`} aria-hidden />
        <div>
          <p className="text-2xl font-black">{days > 0 ? t('quest.streak', { n: days }) : t('quest.streakNone')}</p>
          <p className="text-sm font-bold text-white/90">
            {today ? t('quest.streakDone') : days > 0 ? t('quest.streakHint') : t('quest.streakStart')}
          </p>
        </div>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
        {STREAK_BONUS.map((b) => {
          const reached = days >= b.days;
          return (
            <li
              key={b.days}
              className={`rounded-2xl px-2 py-2 text-sm font-extrabold ${
                reached ? 'bg-amber-300 text-slate-900' : b === next ? 'bg-white/25 ring-2 ring-white/70' : 'bg-white/15'
              }`}
            >
              <span className="flex items-center justify-center gap-1">
                {reached && <Check className="size-4" aria-hidden strokeWidth={3} />}
                {t('quest.streakBonus', { n: b.days })}
              </span>
              <span className="inline-flex items-center gap-1">
                +{b.coins} <Coins className="size-3.5" aria-hidden />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** "New quests in 5 h 12 min" (local midnight). */
export function ResetTimer() {
  const { t } = useT();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      setLeft(Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000)));
    };
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="text-sm font-bold text-muted">
      {left === null ? ' ' : t('quest.reset', { h: Math.floor(left / 60), m: left % 60 })}
    </span>
  );
}
