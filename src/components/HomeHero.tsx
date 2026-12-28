'use client';

import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { WORDS, type Word } from '@/data/words';
import { speak } from '@/lib/speech';
import { useT } from '@/lib/i18n';

const WEEK_MS = 7 * 24 * 3600 * 1000;
/** Monday 5 Jan 2026, so the word changes every Monday. */
const FIRST_MONDAY = Date.UTC(2026, 0, 5);

/** The same word for everyone all week: two characters, with a simple meaning. */
function wordOfTheWeek(now: Date): Word {
  const pool = WORDS.filter((w) => w.zh && [...w.hanzi].length === 2 && w.level <= 6);
  const week = Math.floor((now.getTime() - FIRST_MONDAY) / WEEK_MS);
  return pool[(((week * 7919) % pool.length) + pool.length) % pool.length];
}

/** EXPERIMENT: no box. The week's word sits on the scenery and leans with the cursor. */
export function HomeHero() {
  const { t } = useT();
  const ref = useRef<HTMLElement>(null);
  const [word, setWord] = useState<Word | null>(null);

  useEffect(() => setWord(wordOfTheWeek(new Date())), []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      ref.current?.style.setProperty('--mx', (e.clientX / window.innerWidth - 0.5).toFixed(3));
      ref.current?.style.setProperty('--my', (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, []);

  return (
    <section ref={ref} className="pt-4 text-center sm:pt-8">
      <p className="text-sm font-black tracking-[0.3em] text-muted">{t('home.ink.label')}</p>
      <div className="min-h-[7.5rem] sm:min-h-[11rem]">
        {word && (
          <>
            <button
              type="button"
              onClick={() => speak(word.hanzi)}
              aria-label={t('home.ink.listen', { word: word.hanzi })}
              className="cursor-pointer text-[5.5rem] leading-tight sm:text-[8.5rem]"
            >
              {[...word.hanzi].map((c, i) => (
                <span key={i} lang="zh-CN" className="hero-char px-1" style={{ '--depth': i ? -26 : 26 } as React.CSSProperties}>
                  {c}
                </span>
              ))}
            </button>
            <p className="flex flex-wrap items-center justify-center gap-x-2 text-sm">
              <span className="font-bold text-brand">{word.pinyin}</span>
              <span className="text-muted">{word.zh}</span>
              <Volume2 className="size-4 text-brand" aria-hidden />
            </p>
          </>
        )}
      </div>
      <h1 className="mt-8 text-4xl font-black leading-tight sm:text-5xl">{t('home.hero.title')}</h1>
      <svg className="brush-line mx-auto mt-1 h-5 w-72 max-w-full text-red-500" viewBox="0 0 300 20" fill="none" aria-hidden>
        <path d="M6 13 C70 4 150 6 210 9 S275 14 294 7" stroke="currentColor" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
      </svg>
      <p className="mx-auto mt-3 max-w-2xl text-lg text-muted">{t('home.hero.sub')}</p>
    </section>
  );
}
