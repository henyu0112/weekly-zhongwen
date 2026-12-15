'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, HeartCrack, Lock, PartyPopper, RotateCcw, Star, Volume2, X } from 'lucide-react';
import { GameArt } from '@/components/GameArt';
import { WordArt } from '@/components/WordArt';
import { beep } from '@/lib/sound';
import { speak } from '@/lib/speech';
import { RewardPanel } from '@/components/RewardPanel';
import type { RewardSummary } from '@/lib/economy';
import { profileStore, useProfile } from '@/lib/profile';
import type { GameProps } from '@/lib/types';
import { drawScene } from './draw';
import { BIRDS, H, LauncherGame, SLING, W, type BirdKind, type LaunchEvent } from './game';
import { LEVELS, PACKS, QUESTIONS_PER_LEVEL, type LevelDef, type Question } from './levels';

/**
 * 拼音弹弓. Each finished level is reported like any other game (XP, coins,
 * mistake book, quests); best stars per level live in the profile, so levels
 * unlock in order and show up in backups.
 */
const SLUG = 'pinyin-launcher';
const DIFFICULTY = { tone: 'easy', read: 'normal', fort: 'hard' } as const;
/** Stars saved by the first trial version, before they moved into the profile. */
const OLD_STARS_KEY = 'wz.pinyinlauncher';

/** The first level of every pack is open; the rest open once the level before has been cleared. */
function unlocked(level: LevelDef, stars: Record<string, number>): boolean {
  const pack = LEVELS.filter((l) => l.pack === level.pack);
  const i = pack.indexOf(level);
  return i === 0 || (stars[pack[i - 1].id] ?? 0) > 0;
}

const SHELL = 'bg-gradient-to-b from-[#12324a] to-[#1d4a5c] text-white';

export default function PinyinLauncher({ settings, player, onStart, onAnswer, onComplete }: GameProps) {
  const [level, setLevel] = useState<LevelDef | null>(null);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState<LauncherGame | null>(null);
  const [reward, setReward] = useState<RewardSummary | null>(null);
  const profile = useProfile();
  const stars = profile.levels?.[SLUG] ?? {};
  const startedAt = useRef(0);

  // Move stars from the first trial version into the profile, once.
  useEffect(() => {
    try {
      const old = JSON.parse(window.localStorage.getItem(OLD_STARS_KEY) ?? 'null')?.stars as Record<string, number> | undefined;
      if (old) {
        profileStore.set((p) => {
          const mine = { ...p.levels?.[SLUG] };
          for (const [id, n] of Object.entries(old)) mine[id] = Math.max(mine[id] ?? 0, n);
          return { ...p, levels: { ...p.levels, [SLUG]: mine } };
        });
      }
      window.localStorage.removeItem(OLD_STARS_KEY);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const play = (l: LevelDef) => {
    setLevel(l);
    setOver(null);
    setReward(null);
    setRun((n) => n + 1);
    startedAt.current = performance.now();
    onStart?.();
  };
  const finish = useCallback(
    (g: LauncherGame) => {
      setOver(g);
      setReward(
        onComplete({
          levelId: g.level.id,
          score: g.solved * 100 + g.stars() * 50 + g.birds * 20,
          correct: g.solved,
          wrong: g.wrong,
          durationSec: Math.round((performance.now() - startedAt.current) / 1000),
          vocabIds: g.questions.map((q) => q.word.id),
          correctIds: [...g.cleanWords],
          mistakeIds: [...g.missedWords],
          perfectRounds: g.stars() === 3 ? 1 : 0,
          stars: g.stars(),
          difficulty: DIFFICULTY[g.level.pack],
        }),
      );
    },
    [onComplete],
  );

  return (
    <div className={`${SHELL} min-h-[28rem]`}>
      {!level && <Menu stars={stars} onPlay={play} />}
      {level && !over && (
        <Play
          key={run}
          level={level}
          sound={settings.sound}
          sky={player.equipped['launch.sky']}
          sling={player.equipped['launch.sling']}
          onAnswer={(c) => onAnswer?.(c)}
          onOver={finish}
          onRestart={() => play(level)}
          onQuit={() => setLevel(null)}
        />
      )}
      {level && over && (
        <Over
          game={over}
          reward={reward}
          next={LEVELS.find((l, i) => i > LEVELS.indexOf(level) && l.pack === level.pack)}
          onAgain={() => play(level)}
          onNext={play}
          onMenu={() => {
            setLevel(null);
            setOver(null);
          }}
        />
      )}
    </div>
  );
}

function Stars({ n, size = 'size-5' }: { n: number; size?: string }) {
  return (
    <span className="flex justify-center gap-0.5" role="img" aria-label={`${n}颗星`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} aria-hidden className={`${size} ${i <= n ? 'fill-amber-300 text-amber-300' : 'text-white/30'}`} />
      ))}
    </span>
  );
}

// ---------- menu ----------
function Menu({ stars, onPlay }: { stars: Record<string, number>; onPlay: (l: LevelDef) => void }) {
  const total = LEVELS.length * 3;
  const got = LEVELS.reduce((n, l) => n + (stars[l.id] ?? 0), 0);
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-5 sm:p-7">
      <div className="text-center">
        <GameArt slug="pinyin-launcher" className="mx-auto size-24" />
        <h2 className="mt-1 text-4xl font-black">拼音弹弓</h2>
        <p className="mt-2 inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-slate-900">
          试玩版
        </p>
        <p className="mt-3 text-sm font-bold text-white/75">向后拉动小鸟，瞄准举着正确拼音的年兽，松手发射！</p>
        <p className="mt-2 inline-flex items-center gap-1 text-sm font-black text-amber-200">
          <Star className="size-4 fill-amber-300 text-amber-300" aria-hidden /> {got} / {total}
        </p>
      </div>
      {PACKS.map((pack) => {
        const levels = LEVELS.filter((l) => l.pack === pack.id);
        const packStars = levels.reduce((n, l) => n + (stars[l.id] ?? 0), 0);
        return (
          <section key={pack.id} aria-labelledby={`pack-${pack.id}`}>
            <div className="mb-2 flex items-end justify-between gap-2">
              <div>
                <h3 id={`pack-${pack.id}`} className="text-lg font-black text-amber-200">
                  {pack.title}
                </h3>
                <p className="text-xs font-bold text-white/60">{pack.sub}</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-black text-white/70">
                <Star className="size-3.5 fill-amber-300 text-amber-300" aria-hidden /> {packStars}/{levels.length * 3}
              </span>
            </div>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {levels.map((l) => {
                const open = unlocked(l, stars);
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      disabled={!open}
                      onClick={() => onPlay(l)}
                      className="flex h-full w-full flex-col items-center gap-1 rounded-2xl border-2 border-white/20 bg-white/10 p-3 text-center transition enabled:hover:bg-white/20 enabled:active:scale-[0.98] disabled:opacity-45"
                    >
                      <span
                        className={`grid size-11 place-items-center rounded-xl text-xl font-black ${
                          open ? 'bg-amber-300 text-slate-900' : 'bg-white/15 text-white/70'
                        }`}
                      >
                        {open ? LEVELS.indexOf(l) + 1 : <Lock className="size-5" aria-label="未解锁" />}
                      </span>
                      <span className="text-sm font-black leading-tight">{l.title}</span>
                      {l.lineup && (
                        <span className="text-[11px] font-bold text-white/60">
                          {[...new Set(l.lineup)].map((k) => BIRDS[k].name).join('、')}
                        </span>
                      )}
                      <Stars n={stars[l.id] ?? 0} size="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// ---------- playing ----------
type Message = { id: number; tone: 'good' | 'bad' | 'info'; text: string };

function Play({
  level,
  sound,
  sky,
  sling,
  onAnswer,
  onOver,
  onRestart,
  onQuit,
}: {
  level: LevelDef;
  sound: boolean;
  sky?: string;
  sling?: string;
  onAnswer: (correct: boolean) => void;
  onOver: (g: LauncherGame) => void;
  onRestart: () => void;
  onQuit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<LauncherGame | null>(null);
  const dragging = useRef(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const [index, setIndex] = useState(0);
  const [card, setCard] = useState<Question | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  /** The bird on the sling (or in the air), for the hint under the board. */
  const [kind, setKind] = useState<BirdKind | null>(null);
  const [flying, setFlying] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const game = new LauncherGame(level);
    gameRef.current = game;
    const say = (tone: Message['tone'], text: string) => setMessage({ id: Date.now(), tone, text });

    const ask = () => {
      setQuestion(game.question);
      setIndex(game.index);
      setCard(null);
      setMessage(null);
      // Tone levels are about listening. Reading levels stay silent, or the voice would give it away.
      if (level.skill === 'tone' && sound) speak(game.question.word.hanzi);
    };
    ask();

    const handle = (e: LaunchEvent) => {
      if (e.type === 'launch') {
        setMessage(null);
        setFlying(true);
      }
      if (e.type === 'break') beep(e.material === 'glass' ? 'good' : 'boom', sound);
      if (e.type === 'dash') beep('good', sound);
      if (e.type === 'right') {
        if (!level.shelters) beep('boom', sound);
        beep('good', sound);
        setCard(e.question);
        onAnswer(true);
        if (sound) speak(e.question.word.hanzi);
      }
      if (e.type === 'wrong') {
        onAnswer(false);
        beep('bad', sound);
        say('bad', `这是 ${e.picked}，不是「${e.question.word.hanzi}」的读音`);
      }
      if (e.type === 'miss') say('info', level.shelters ? '没打中小屋，再试一次！' : '没打中年兽，再试一次！');
      if (e.type === 'next') ask();
      if (e.type === 'over') {
        beep('end', sound);
        onOver(game);
      }
    };

    const resize = () => {
      const width = canvas.clientWidth;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round((width * dpr * H) / W);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      game.update(Math.min(0.1, (now - last) / 1000));
      last = now;
      const s = canvas.width / W;
      ctx.setTransform(s, 0, 0, s, 0, 0);
      drawScene(ctx, game, { sky, sling });
      const next = game.phase === 'aim' ? (game.waiting[0] ?? null) : game.phase === 'fly' ? game.birdKind : null;
      setKind((k) => (k === next ? k : next));
      setFlying((f) => (f === (game.phase === 'fly') ? f : game.phase === 'fly'));
      game.events.splice(0).forEach(handle);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      game.destroy();
    };
    // The sound setting is read once per try.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = gameRef.current;
      if (!g || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test((e.target as HTMLElement)?.tagName)) return;
      const nudge: Record<string, [number, number]> = {
        ArrowUp: [-0.03, 0],
        ArrowDown: [0.03, 0],
        ArrowLeft: [0, -0.03],
        ArrowRight: [0, 0.03],
      };
      if (nudge[e.key]) g.nudge(...nudge[e.key]);
      else if (e.key === ' ') {
        if (g.phase === 'fly') g.ability();
        else g.release();
      }
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /** Dragging can start anywhere; the pull follows the finger from where it began. */
  const start = useRef({ x: 0, y: 0 });
  const toWorld = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const move = (e: React.PointerEvent) => {
    const g = gameRef.current;
    if (!dragging.current || !g) return;
    const p = toWorld(e);
    g.aimAt(SLING.x + p.x - start.current.x, SLING.y + p.y - start.current.y);
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button type="button" onClick={onQuit} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-white/15 px-3 text-sm font-extrabold hover:bg-white/25">
          <ArrowLeft className="size-4" aria-hidden /> 关卡
        </button>
        <span className="text-sm font-black">
          {level.title} · 第 {index + 1}/{QUESTIONS_PER_LEVEL} 题
        </span>
        <button
          type="button"
          aria-label="重新开始"
          onClick={onRestart}
          className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25"
        >
          <RotateCcw className="size-5" aria-hidden />
        </button>
      </div>

      {question && (
        <div className="flex items-center justify-center gap-3 bg-amber-300 px-3 py-2 text-slate-900" aria-live="polite">
          {question.word.art && <WordArt id={question.word.art} className="size-11" />}
          <span lang="zh-CN" className="text-4xl font-black">
            {question.word.hanzi}
          </span>
          {level.skill === 'tone' && (
            <button
              type="button"
              aria-label="再听一次"
              onClick={() => speak(question.word.hanzi)}
              className="grid size-11 place-items-center rounded-full bg-slate-900 text-white active:scale-95"
            >
              <Volume2 className="size-5" aria-hidden />
            </button>
          )}
          <span className="text-sm font-bold">{level.skill === 'tone' ? '是哪个声调？' : '怎么读？'}</span>
        </div>
      )}

      {/* Never taller than the screen, so the question stays in view while aiming. */}
      <div className="relative mx-auto" style={{ maxWidth: `calc((100dvh - 14rem) * ${W / H})`, minWidth: 'min(100%, 20rem)' }}>
        <canvas
          ref={canvasRef}
          aria-label={`拖动小鸟发射，或用方向键瞄准、空格键发射。选项：${question?.options.join('、') ?? ''}`}
          role="img"
          className="block w-full cursor-grab touch-none select-none active:cursor-grabbing"
          style={{ aspectRatio: `${W} / ${H}` }}
          onPointerDown={(e) => {
            if (gameRef.current?.phase === 'fly') return gameRef.current.ability();
            if (gameRef.current?.phase !== 'aim') return;
            dragging.current = true;
            start.current = toWorld(e);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* the drag still works inside the canvas */
            }
          }}
          onPointerMove={move}
          onPointerUp={() => {
            if (dragging.current) gameRef.current?.release();
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
            gameRef.current?.aimAt(SLING.x, SLING.y);
          }}
        />

        {card && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
            <div className="pop-in flex items-center gap-3 rounded-3xl bg-white px-5 py-2.5 text-slate-900 shadow-2xl">
              <Check className="size-8 rounded-full bg-emerald-500 p-1 text-white" strokeWidth={3.5} aria-hidden />
              <div>
                <p className="text-sm font-bold text-emerald-700">{card.answer}</p>
                <p lang="zh-CN" className="text-3xl font-black leading-tight">
                  {card.word.hanzi}
                </p>
                {card.word.zh && <p className="max-w-56 text-xs font-bold text-slate-500">{card.word.zh}</p>}
              </div>
            </div>
          </div>
        )}
        {message && !card && (
          <p
            key={message.id}
            role="status"
            className={`pop-in pointer-events-none absolute inset-x-3 top-3 mx-auto flex w-fit items-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold shadow-lg ${
              message.tone === 'bad' ? 'bg-red-600' : 'bg-slate-800'
            }`}
          >
            {message.tone === 'bad' && <X className="size-5 shrink-0" strokeWidth={3} aria-hidden />}
            {message.text}
          </p>
        )}
        {kind && (kind !== 'normal' || level.lineup) && (
          <p className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-slate-900/70 px-3 py-1 text-xs font-extrabold sm:text-sm">
            {flying ? '飞行中：' : '下一只：'}
            {BIRDS[kind].name} · {BIRDS[kind].tip}
          </p>
        )}
        {!message && !card && index === 0 && (
          <p className="pointer-events-none absolute inset-x-3 top-3 mx-auto w-fit rounded-2xl bg-slate-900/60 px-4 py-2 text-center text-sm font-extrabold">
            {level.tip}
          </p>
        )}
      </div>
    </div>
  );
}

// ---------- results ----------
function Over({
  game,
  reward,
  next,
  onAgain,
  onNext,
  onMenu,
}: {
  game: LauncherGame;
  reward: RewardSummary | null;
  next?: LevelDef;
  onAgain: () => void;
  onNext: (l: LevelDef) => void;
  onMenu: () => void;
}) {
  const btn = 'min-h-12 rounded-full px-5 font-extrabold active:scale-95';
  return (
    <div className="mx-auto max-w-md space-y-5 p-6 text-center">
      <span
        aria-hidden
        className={`mx-auto grid size-20 place-items-center rounded-full ${game.won ? 'bg-amber-300/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'}`}
      >
        {game.won ? <PartyPopper className="size-11" strokeWidth={1.7} /> : <HeartCrack className="size-11" strokeWidth={1.7} />}
      </span>
      <h2 className="text-3xl font-black">{game.won ? '过关！' : '小鸟用完了'}</h2>
      <Stars n={game.stars()} size="size-10" />
      <div className="grid grid-cols-3 gap-2">
        {[
          ['打对', `${game.solved}/${QUESTIONS_PER_LEVEL}`],
          ['选错', game.wrong],
          ['没打中', game.misses],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white/10 py-3">
            <div className="text-xs font-bold text-white/60">{label}</div>
            <div className="text-2xl font-black">{value}</div>
          </div>
        ))}
      </div>
      {reward && <RewardPanel reward={reward} />}
      <ul className="space-y-1.5 text-left">
        {game.questions.map((q) => (
          <li key={q.word.id} className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-2">
            <span lang="zh-CN" className="text-2xl font-black">
              {q.word.hanzi}
            </span>
            <span className="flex-1 font-bold text-amber-200">{q.answer}</span>
            {game.missedWords.has(q.word.id) && (
              <span className="text-xs font-extrabold text-rose-200">已存进错题本</span>
            )}
            <button
              type="button"
              aria-label={`听「${q.word.hanzi}」的发音`}
              onClick={() => speak(q.word.hanzi)}
              className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <Volume2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        {game.won && next && (
          <button type="button" onClick={() => onNext(next)} className={`${btn} bg-amber-300 text-slate-900 sm:col-span-2`}>
            下一关：{next.title}
          </button>
        )}
        <button type="button" onClick={onAgain} className={`${btn} ${game.won && next ? 'bg-white/15 hover:bg-white/25' : 'bg-amber-300 text-slate-900'}`}>
          再玩一次
        </button>
        <button type="button" onClick={onMenu} className={`${btn} border-2 border-white/30 hover:bg-white/10`}>
          选择关卡
        </button>
      </div>
    </div>
  );
}
