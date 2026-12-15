'use client';

import Link from 'next/link';
import { ArrowLeft, Construction, Lock, Trophy } from 'lucide-react';
import { TOPICS, getGame } from '@/games/catalog';
import { GameArt } from './GameArt';
import { TopicIcon } from './TopicIcon';
import { GamePlayer } from './GamePlayer';
import { formatDate, loc, useT } from '@/lib/i18n';
import { isReleased, useNow } from '@/lib/games';
import { levelRangeText } from '@/lib/levels';
import { FEATURES } from '@/lib/config';
import { useProfile } from '@/lib/profile';

export function GameView({ slug }: { slug: string }) {
  const { t, locale } = useT();
  const now = useNow();
  const profile = useProfile();
  const game = getGame(slug);
  if (!game) return null;

  const released = isReleased(game, now);
  const best = profile.stats.bestScores[slug];

  return (
    <div className="space-y-6">
      <Link href="/games" className="inline-flex items-center gap-1 text-sm font-bold text-brand">
        <ArrowLeft className="size-4" aria-hidden /> {t('game.back')}
      </Link>

      <header className="flex items-center gap-4">
        <div
          aria-hidden
          className={`grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${game.gradient}`}
        >
          <GameArt slug={game.slug} className="size-12" />
        </div>
        <div>
          <h1 className="text-3xl font-black">
            {loc(game.title, locale)}{' '}
            <span className="text-lg font-semibold text-muted">{loc(game.title, locale === 'en' ? 'zh' : 'en')}</span>
          </h1>
          <p className="text-sm font-bold text-muted">
            {t('game.week', { date: formatDate(game.releaseDate, locale) })}
            {game.inspiredBy && <> · {t('game.inspiredBy', { name: game.inspiredBy })}</>}
          </p>
        </div>
      </header>

      {!released ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line p-10 text-center text-muted">
          <Lock className="size-10 text-brand" aria-hidden strokeWidth={1.8} />
          {t('game.notReleased', { date: formatDate(game.releaseDate, locale) })}
        </div>
      ) : game.playable || (game.trial && FEATURES.devTools) ? (
        <GamePlayer slug={slug} />
      ) : (
        <div className="rounded-3xl border border-dashed border-line bg-surface p-10 text-center">
          <Construction className="mx-auto size-14 text-brand" aria-hidden strokeWidth={1.6} />
          <h2 className="mt-3 text-xl font-extrabold">{t('game.underConstruction')}</h2>
          <p className="mx-auto mt-2 max-w-md text-muted">{t('game.underConstructionDesc')}</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-extrabold">{t('game.about')}</h2>
          <p className="mt-2 text-muted">{loc(game.description, locale)}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold text-brand">
              {levelRangeText(game.standards, locale)}
            </span>
            {game.topics.map((tp) => (
              <span key={tp} className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-xs font-bold">
                <TopicIcon id={tp} /> {loc(TOPICS[tp].label, locale)}
              </span>
            ))}
          </div>
        </section>
        <section className="rounded-3xl border border-line bg-surface p-5">
          <h2 className="font-extrabold">{t('game.howTo')}</h2>
          <p className="mt-2 text-muted">{loc(game.howTo, locale)}</p>
          {best !== undefined && (
            <p className="mt-3 flex items-center gap-1.5 font-bold text-brand">
              <Trophy className="size-4" aria-hidden /> {t('game.best', { n: best })}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
