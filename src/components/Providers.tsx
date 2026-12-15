'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { rememberPage } from '@/lib/nav';
import { useSettings } from '@/lib/settings';
import { ProgressToasts } from './ProgressToasts';
import { emit } from '@/lib/events';
import { FEATURES } from '@/lib/config';

/** Applies settings to <html> and wires platform-wide event listeners. */
export function Providers({ children }: { children: React.ReactNode }) {
  const { language, theme, textSize } = useSettings();
  const pathname = usePathname();

  // Track the last non-settings page so the Settings button can return to it.
  useEffect(() => rememberPage(pathname), [pathname]);

  // Quests and achievements need the word database, so they load after the page does.
  useEffect(() => {
    if (!FEATURES.quests) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    void import('@/lib/progress').then((m) => {
      if (!cancelled) stop = m.startProgress();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    emit('daily_visit', { date: new Date().toISOString().slice(0, 10) });
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  }, [language]);

  useEffect(() => {
    document.documentElement.dataset.size = textSize;
  }, [textSize]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);

  return (
    <>
      {children}
      {FEATURES.quests && <ProgressToasts />}
    </>
  );
}
