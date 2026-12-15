'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { QuestList, ResetTimer, StreakBanner } from './DailyQuests';

export function QuestsView() {
  const { t } = useT();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <h1 className="text-3xl font-black">{t('quest.title')}</h1>
        <p className="mt-1 text-muted">{t('quest.sub')}</p>
      </header>
      <StreakBanner />
      <section aria-label={t('quest.title')} className="space-y-2.5">
        <div className="flex justify-end">
          <ResetTimer />
        </div>
        <QuestList />
      </section>
      <Link href="/profile/#achievements" className="inline-flex items-center gap-1 text-sm font-bold text-brand">
        {t('quest.toAchievements')} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}
