'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CircleCheckBig, Coins, Flame, Gift, Trophy, X, type LucideIcon } from 'lucide-react';
import { achievementName, tierKey } from '@/data/achievements';
import { QUEST_BY_ID } from '@/data/quests';
import { on, type ProgressNotice } from '@/lib/events';
import { loc, useT } from '@/lib/i18n';

type Toast = ProgressNotice | { type: 'achievements'; count: number; coins: number };

const SHOW_MS = 4500;

/** Several achievements at once (e.g. credit for old progress) become one message. */
function group(notices: ProgressNotice[]): Toast[] {
  const unlocked = notices.filter((n) => n.type === 'achievement');
  if (unlocked.length <= 2) return notices;
  return [
    ...notices.filter((n) => n.type !== 'achievement'),
    { type: 'achievements', count: unlocked.length, coins: unlocked.reduce((s, n) => s + n.coins, 0) },
  ];
}

/** Pops up finished quests, streak bonuses and unlocked achievements, one at a time. */
export function ProgressToasts() {
  const { t, locale } = useT();
  const [queue, setQueue] = useState<Toast[]>([]);
  const [shown, setShown] = useState(0);
  const close = () => {
    setQueue((q) => q.slice(1));
    setShown((n) => n + 1);
  };
  // Nothing outside a fullscreen game is visible, so messages wait until it closes.
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => on('progress', (notices) => setQueue((q) => [...q, ...group(notices)])), []);
  useEffect(() => {
    const check = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', check);
    return () => document.removeEventListener('fullscreenchange', check);
  }, []);

  const toast = fullscreen ? undefined : queue[0];
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(close, SHOW_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const view = toast && describe(toast);

  function describe(n: Toast): { Icon: LucideIcon; title: string; text?: string; coins?: number; href: string; action?: string; gold?: boolean } {
    switch (n.type) {
      case 'quest':
        return {
          Icon: CircleCheckBig,
          title: t('toast.quest'),
          text: QUEST_BY_ID[n.id] && loc(QUEST_BY_ID[n.id].text, locale),
          href: '/quests',
          action: t('toast.questClaim'),
        };
      case 'streak':
        return { Icon: Flame, title: t('toast.streak', { n: n.days }), coins: n.coins, href: '/quests' };
      case 'carried':
        return { Icon: Gift, title: t('toast.carried'), coins: n.coins, href: '/quests' };
      case 'achievement':
        return {
          Icon: Trophy,
          title: t('toast.achievement'),
          text: achievementName(tierKey(n.id, n.tier), locale),
          coins: n.coins,
          href: '/profile/#achievements',
          gold: true,
        };
      case 'achievements':
        return {
          Icon: Trophy,
          title: t('toast.achievements', { n: n.count }),
          coins: n.coins,
          href: '/profile/#achievements',
          gold: true,
        };
    }
  }

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {view && (
        <div
          key={shown}
          className={`pop-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-3xl border bg-surface p-3 shadow-2xl ${
            view.gold ? 'level-glow border-amber-400' : 'border-line'
          }`}
        >
          <Link href={view.href} onClick={close} className="flex min-w-0 flex-1 items-center gap-3">
            <span
              aria-hidden
              className={`grid size-12 shrink-0 place-items-center rounded-2xl ${
                view.gold ? 'bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-950' : 'bg-soft text-brand'
              }`}
            >
              <view.Icon className="size-7" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-black">{view.title}</span>
              {view.text && <span className="block truncate text-sm font-bold text-muted">{view.text}</span>}
              {view.action && <span className="block text-sm font-extrabold text-brand">{view.action}</span>}
            </span>
            {view.coins !== undefined && (
              <span className="inline-flex shrink-0 items-center gap-1 font-black text-amber-600 dark:text-amber-400">
                +{view.coins} <Coins className="size-4" aria-hidden />
              </span>
            )}
          </Link>
          <button
            type="button"
            aria-label={t('toast.close')}
            onClick={close}
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-soft"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
