'use client';

import Link from 'next/link';
import { ArrowRight, CalendarDays, Layers, ListChecks, Smartphone, Star } from 'lucide-react';
import { QuestList } from './DailyQuests';
import { GameCard } from './GameCard';
import { HomeHero } from './HomeHero';
import { FEATURES } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { useReleasedGames } from '@/lib/games';

export function HomeView() {
  const { t } = useT();
  const games = useReleasedGames();
  const [featured, ...past] = games;

  const steps = [
    { Icon: CalendarDays, title: t('home.how.1.title'), desc: t('home.how.1.desc') },
    { Icon: Layers, title: t('home.how.2.title'), desc: t('home.how.2.desc') },
    { Icon: Smartphone, title: t('home.how.3.title'), desc: t('home.how.3.desc') },
  ];

  return (
    <div className="space-y-14">
      <HomeHero />

      {featured && (
        <section aria-labelledby="this-week" className="reveal">
          <h2 id="this-week" className="mb-4 flex items-center gap-2 text-xl font-extrabold">
            <Star className="size-5 fill-amber-400 text-amber-500" aria-hidden /> {t('home.thisWeek')}
          </h2>
          <GameCard game={featured} featured />
        </section>
      )}

      {FEATURES.quests && (
        <section aria-labelledby="quests" className="reveal">
          <div className="mb-4 flex items-end justify-between">
            <h2 id="quests" className="flex items-center gap-2 text-xl font-extrabold">
              <ListChecks className="size-5 text-brand" aria-hidden /> {t('quest.title')}
            </h2>
            <Link href="/quests" className="inline-flex items-center gap-1 text-sm font-bold text-brand">
              {t('quest.viewAll')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <QuestList compact />
        </section>
      )}

      <section aria-labelledby="how" className="reveal">
        <h2 id="how" className="mb-4 text-xl font-extrabold">
          {t('home.how.title')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ Icon, title, desc }) => (
            <div key={title} className="glow rounded-3xl border border-line bg-surface/80 p-5 backdrop-blur-sm">
              <span className="grid size-12 place-items-center rounded-2xl bg-soft text-brand">
                <Icon className="size-6" aria-hidden strokeWidth={2} />
              </span>
              <h3 className="mt-3 font-extrabold">{title}</h3>
              <p className="mt-1 text-sm text-muted">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past" className="reveal">
          <div className="mb-4 flex items-end justify-between">
            <h2 id="past" className="text-xl font-extrabold">
              {t('home.recent')}
            </h2>
            <Link href="/games" className="inline-flex items-center gap-1 text-sm font-bold text-brand">
              {t('home.viewAll')} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {past.slice(0, 3).map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
