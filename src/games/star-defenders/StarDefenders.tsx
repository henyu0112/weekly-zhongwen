'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Crosshair, HeartCrack, Pause, Play as PlayIcon, PartyPopper, RotateCcw, Shield, Star, Volume2, X } from 'lucide-react';
import { GameArt } from '@/components/GameArt';
import { WordArt } from '@/components/WordArt';
import { RewardPanel } from '@/components/RewardPanel';
import { beep } from '@/lib/sound';
import { speak } from '@/lib/speech';
import type { RewardSummary } from '@/lib/economy';
import { useProfile } from '@/lib/profile';
import type { GameProps } from '@/lib/types';
import type { Word } from '@/data/words';
import { drawScene } from './draw';
import type { DefenseSkin } from './skins';
import { H, POWER_NAME, SHIELDS, ShooterGame, W, type GameEvent } from './game';
import { BOSS_NAME, MISSIONS, WAVES_PER_RUN, WAVE_NAME, type MissionDef, type Question } from './waves';

/**
 * 汉字保卫战. Every run is generated at random (see waves.ts): 4 waves of
 * different question types and enemy types, then one of two bosses. Each wave
 * asks one question: shoot every enemy carrying the answer, leave the others
 * alone, and dodge their shots.
 */
const SLUG = 'star-defenders';
const DIFFICULTY = { lower: 'easy', upper: 'normal', junior: 'hard', senior: 'hard' } as const;
const SHELL = 'bg-gradient-to-b from-[#0b1030] to-[#2a1650] text-white';

export default function StarDefenders({ settings, player, onStart, onAnswer, onComplete }: GameProps) {
  const [mission, setMission] = useState<MissionDef | null>(null);
  const [run, setRun] = useState(0);
  const [over, setOver] = useState<ShooterGame | null>(null);
  const [reward, setReward] = useState<RewardSummary | null>(null);
  const profile = useProfile();
  const stars = profile.levels?.[SLUG] ?? {};
  const startedAt = useRef(0);

  const play = (m: MissionDef) => {
    setMission(m);
    setOver(null);
    setReward(null);
    setRun((n) => n + 1);
    startedAt.current = performance.now();
    onStart?.();
  };
  const finish = useCallback(
    (g: ShooterGame) => {
      setOver(g);
      setReward(
        onComplete({
          levelId: g.run.def.id,
          score: g.score,
          correct: g.solved,
          wrong: g.wrong,
          durationSec: Math.round((performance.now() - startedAt.current) / 1000),
          vocabIds: [...new Set(g.asked.map((w) => w.id))],
          correctIds: [...g.cleanWords],
          mistakeIds: [...g.missedWords],
          perfectRounds: g.stars() === 3 ? 1 : 0,
          stars: g.stars(),
          difficulty: DIFFICULTY[g.run.def.group],
        }),
      );
    },
    [onComplete],
  );

  return (
    <div className={`${SHELL} min-h-[28rem]`}>
      {!mission && <Menu stars={stars} onPlay={play} />}
      {mission && !over && (
        <Play
          key={run}
          mission={mission}
          sound={settings.sound}
          skin={{ ship: player.equipped['defense.ship'], laser: player.equipped['defense.laser'], sky: player.equipped['defense.sky'] }}
          onAnswer={(c) => onAnswer?.(c)}
          onOver={finish}
          onRestart={() => play(mission)}
          onQuit={() => setMission(null)}
        />
      )}
      {mission && over && (
        <Over
          game={over}
          reward={reward}
          onAgain={() => play(mission)}
          onMenu={() => {
            setMission(null);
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
function Menu({ stars, onPlay }: { stars: Record<string, number>; onPlay: (m: MissionDef) => void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-5 sm:p-7">
      <div className="text-center">
        <GameArt slug={SLUG} className="mx-auto size-24" />
        <h2 className="mt-1 text-4xl font-black">汉字保卫战</h2>
        <p className="mt-2 inline-block rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-slate-900">试玩版</p>
        <p className="mt-3 text-sm font-bold text-white/75">
          每次出击都是随机的：4 波不同的题目，再迎战一个首领（{BOSS_NAME.order}或{BOSS_NAME.mask}）。
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {MISSIONS.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onPlay(m)}
              className="flex h-full w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-white/20 bg-white/10 p-4 text-center transition hover:bg-white/20 active:scale-[0.98]"
            >
              <span className="text-xl font-black">{m.title}</span>
              <span className="text-xs font-bold text-white/60">{m.sub}</span>
              <Stars n={stars[m.id] ?? 0} />
            </button>
          </li>
        ))}
      </ul>
      <div className="grid gap-x-4 gap-y-2 rounded-2xl bg-white/10 p-4 text-sm font-bold text-white/80 sm:grid-cols-2">
        <p>
          <span className="text-amber-200">电脑：</span>方向键或 WASD 移动，按住空格射击，P 暂停。
        </p>
        <p>
          <span className="text-amber-200">手机：</span>在画面上拖动飞船，按住右下角的按钮射击。
        </p>
        <p>
          <span className="text-amber-200">打错：</span>外星怪会生气，冲向你并加快射击。
        </p>
        <p>
          <span className="text-teal-200">变形怪：</span>牌子会翻面，要在显示答案时才打！
        </p>
        <p>
          <span className="text-slate-300">护甲怪：</span>第一枪只会打碎护甲，要再补一枪。
        </p>
        <p>
          <span className="text-amber-300">补给船：</span>打中它一定会掉道具。
        </p>
      </div>
    </div>
  );
}

// ---------- playing ----------
type Card = { id: number; title: string; sub: string };
type Message = { id: number; text: string };
interface Hud {
  key: string;
  shields: number;
  bubble: boolean;
  score: number;
  combo: number;
  power: string;
  paused: boolean;
  logLength: number;
}

function Play({
  mission,
  sound,
  skin,
  onAnswer,
  onOver,
  onRestart,
  onQuit,
}: {
  mission: MissionDef;
  sound: boolean;
  skin: DefenseSkin;
  onAnswer: (correct: boolean) => void;
  onOver: (g: ShooterGame) => void;
  onRestart: () => void;
  onQuit: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<ShooterGame | null>(null);
  // Read by the draw loop without restarting the game.
  const skinRef = useRef(skin);
  skinRef.current = skin;
  const [hud, setHud] = useState<Hud | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    // Listening questions need sound, so they only appear when it is on.
    const game = new ShooterGame(mission, { listen: sound });
    gameRef.current = game;
    let cardTimer: ReturnType<typeof setTimeout> | undefined;
    let msgTimer: ReturnType<typeof setTimeout> | undefined;
    const showCard = (c: Omit<Card, 'id'>) => {
      setCard({ ...c, id: Date.now() });
      clearTimeout(cardTimer);
      cardTimer = setTimeout(() => setCard(null), 2000);
    };
    const say = (text: string) => {
      setMessage({ id: Date.now(), text });
      clearTimeout(msgTimer);
      msgTimer = setTimeout(() => setMessage(null), 1800);
    };
    // Only pinyin and listening questions are read aloud; the others would give the answer away.
    const readOut = (q: Question) => {
      if ((q.kind === 'find' || q.kind === 'listen') && sound && q.speak) speak(q.speak);
    };

    const handle = (e: GameEvent) => {
      switch (e.type) {
        case 'wave':
          readOut(game.run.waves[e.index]);
          break;
        case 'question':
          readOut(e.q);
          break;
        case 'boss':
          beep('boom', sound);
          break;
        case 'hit':
        case 'supply':
        case 'block':
        case 'power':
          beep('good', sound);
          break;
        case 'armor':
          beep('boom', sound);
          break;
        case 'wrong':
          beep('bad', sound);
          onAnswer(false);
          say(game.boss?.kind === 'order' ? `「${e.picked}」不是下一个字，看看拼音！` : `「${e.picked}」不对，再看看题目！`);
          break;
        case 'hurt':
          beep('boom', sound);
          break;
        case 'clear': {
          onAnswer(true);
          const fill = e.q.kind === 'fill';
          showCard({ title: fill ? e.q.explain : e.q.answer, sub: fill ? e.q.word.en : e.q.explain });
          if (sound) speak(fill ? e.q.explain : e.q.answer);
          break;
        }
        case 'bossWord':
          onAnswer(true);
          beep('end', sound);
          showCard({ title: e.word.hanzi, sub: e.word.pinyin });
          if (sound) speak(e.word.hanzi);
          break;
        case 'over':
          beep(e.won ? 'end' : 'bad', sound);
          // Let the explosion play for a moment before the results.
          setTimeout(() => onOver(game), e.won ? 300 : 1200);
          break;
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
      game.update(Math.min(0.05, (now - last) / 1000));
      last = now;
      const s = canvas.width / W;
      ctx.setTransform(s, 0, 0, s, 0, 0);
      drawScene(ctx, game, skinRef.current);
      game.events.splice(0).forEach(handle);
      const b = game.boss;
      const power = (Object.keys(game.powers) as (keyof typeof game.powers)[]).find((k) => game.powers[k] > 0);
      const next: Hud = {
        key: b ? `boss|${b.phase}|${b.wordIndex}|${b.progress}|${b.qIndex}` : `wave|${game.waveIndex}`,
        shields: game.ship.shields,
        bubble: game.ship.bubble,
        score: game.score,
        combo: game.combo,
        power: power ? `${POWER_NAME[power]} ${Math.ceil(game.powers[power])}` : '',
        paused: game.paused,
        logLength: game.log.length,
      };
      setHud((h) => (h && (Object.keys(next) as (keyof Hud)[]).every((k) => h[k] === next[k]) ? h : next));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Pause when the player switches away, so they never lose shields while gone.
    const away = () => {
      if (document.hidden) game.paused = true;
    };
    const blur = () => {
      game.paused = true;
      game.firing = false;
      game.move = { x: 0, y: 0 };
    };
    document.addEventListener('visibilitychange', away);
    window.addEventListener('blur', blur);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clearTimeout(cardTimer);
      clearTimeout(msgTimer);
      document.removeEventListener('visibilitychange', away);
      window.removeEventListener('blur', blur);
    };
    // The sound setting is read once per try.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mission]);

  // Keyboard: held keys move the ship, Space fires while held.
  useEffect(() => {
    const held = new Set<string>();
    const apply = () => {
      const g = gameRef.current;
      if (!g) return;
      const has = (...k: string[]) => k.some((x) => held.has(x));
      g.move = {
        x: (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0),
        y: (has('arrowdown', 's') ? 1 : 0) - (has('arrowup', 'w') ? 1 : 0),
      };
      g.firing = has(' ');
    };
    const down = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName)) return;
      const k = e.key.toLowerCase();
      const g = gameRef.current;
      if (k === 'p' || k === 'escape') {
        if (g && g.phase !== 'over') g.paused = !g.paused;
        e.preventDefault();
        return;
      }
      if (![' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) return;
      e.preventDefault();
      if (g?.paused && k === ' ') g.paused = false;
      held.add(k);
      apply();
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.key.toLowerCase());
      apply();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Touch / mouse: drag anywhere on the board and the ship follows the same distance.
  const last = useRef<{ id: number; x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gameRef.current;
    if (g?.paused) g.paused = false;
    last.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* the drag still works inside the canvas */
    }
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const l = last.current;
    const g = gameRef.current;
    if (!l || l.id !== e.pointerId || !g) return;
    const scale = W / e.currentTarget.getBoundingClientRect().width;
    // Slightly faster than the finger, so small thumb moves cross the board.
    g.dragBy((e.clientX - l.x) * scale * 1.3, (e.clientY - l.y) * scale * 1.3);
    last.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onUp = () => {
    last.current = null;
  };
  const setFiring = (on: boolean) => {
    const g = gameRef.current;
    if (g) g.firing = on;
  };
  const togglePause = () => {
    const g = gameRef.current;
    if (g && g.phase !== 'over') g.paused = !g.paused;
  };

  const game = gameRef.current;
  void hud?.key; // the prompt re-renders whenever this key changes

  return (
    <div>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button type="button" onClick={onQuit} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-white/15 px-3 text-sm font-extrabold hover:bg-white/25">
          <ArrowLeft className="size-4" aria-hidden /> 任务
        </button>
        <div className="flex items-center gap-3 text-sm font-black">
          <ShieldRow hud={hud} />
          <span className="tabular-nums">{hud?.score ?? 0} 分</span>
        </div>
        <div className="flex gap-1.5">
          <button type="button" aria-label={hud?.paused ? '继续' : '暂停'} onClick={togglePause} className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25">
            {hud?.paused ? <PlayIcon className="size-5" aria-hidden /> : <Pause className="size-5" aria-hidden />}
          </button>
          <button type="button" aria-label="重新开始" onClick={onRestart} className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25">
            <RotateCcw className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      {/* Phones and narrow screens: the question sits above the board. */}
      <div className="bg-amber-300 px-3 py-2 text-slate-900 lg:hidden" aria-live="polite">
        {game && <Prompt game={game} compact />}
      </div>

      {/* Wide screens: the same board in the middle, with panels on both sides. */}
      <div className="lg:flex lg:justify-center lg:gap-4 lg:px-4 lg:pb-4">
        <aside className="hidden w-60 shrink-0 flex-col gap-3 pt-1 lg:flex xl:w-72">
          <div className="rounded-3xl bg-amber-300 p-4 text-slate-900 shadow-lg">{game && <Prompt game={game} />}</div>
          {game && <Progress game={game} />}
          <div className="rounded-2xl bg-white/10 p-4 text-sm font-bold text-white/70">
            <p className="mb-1 text-xs font-black text-white/50">操作</p>
            <p>方向键 / WASD 移动</p>
            <p>按住空格射击 · P 暂停</p>
          </div>
        </aside>

        {/* Never taller than the screen. Wide screens have no question bar above the board, so it can be taller. */}
        <div className="relative mx-auto w-full min-w-[min(100%,18rem)] max-w-[calc((100dvh_-_12rem)*2/3)] lg:mx-0 lg:max-w-[calc((100dvh_-_11rem)*2/3)] lg:flex-1">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="拖动或用方向键移动飞船，按住空格或射击按钮射击。"
            className="block w-full touch-none select-none lg:rounded-2xl"
            style={{ aspectRatio: `${W} / ${H}` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          />

          {hud?.power && (
            <p className="pointer-events-none absolute left-2 top-2 rounded-full bg-cyan-500/80 px-3 py-1 text-xs font-black">{hud.power}</p>
          )}
          {hud && hud.combo >= 3 && (
            <p className="pointer-events-none absolute right-2 top-2 rounded-full bg-amber-400/90 px-3 py-1 text-xs font-black text-slate-900">连击 ×{hud.combo}</p>
          )}

          {card && (
            <div className="pointer-events-none absolute inset-x-0 top-[40%] flex justify-center px-3">
              <div key={card.id} className="pop-in flex items-center gap-3 rounded-3xl bg-white px-5 py-2.5 text-slate-900 shadow-2xl">
                <Check className="size-8 shrink-0 rounded-full bg-emerald-500 p-1 text-white" strokeWidth={3.5} aria-hidden />
                <div>
                  <p lang="zh-CN" className="text-3xl font-black leading-tight">
                    {card.title}
                  </p>
                  <p className="max-w-60 text-xs font-bold text-slate-500">{card.sub}</p>
                </div>
              </div>
            </div>
          )}
          {message && !card && (
            <p
              key={message.id}
              role="status"
              className="pop-in pointer-events-none absolute inset-x-3 top-[42%] mx-auto flex w-fit items-center gap-2 rounded-2xl bg-red-600 px-4 py-2 text-sm font-extrabold shadow-lg"
            >
              <X className="size-5 shrink-0" strokeWidth={3} aria-hidden />
              {message.text}
            </p>
          )}

          {/* Fire button for touch screens. Hold to keep firing. */}
          <button
            type="button"
            aria-label="射击（按住）"
            className="absolute bottom-4 right-4 hidden size-20 touch-none select-none place-items-center rounded-full border-4 border-white/50 bg-rose-500/80 shadow-xl active:scale-95 active:bg-rose-600 pointer-coarse:grid"
            onPointerDown={(e) => {
              e.preventDefault();
              setFiring(true);
            }}
            onPointerUp={() => setFiring(false)}
            onPointerCancel={() => setFiring(false)}
            onPointerLeave={() => setFiring(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <Crosshair className="size-9" aria-hidden />
          </button>
        </div>

        <aside className="hidden w-60 shrink-0 flex-col gap-3 pt-1 lg:flex xl:w-72">
          {game && <WordLog game={game} />}
        </aside>
      </div>
    </div>
  );
}

function ShieldRow({ hud }: { hud: Hud | null }) {
  const n = hud?.shields ?? SHIELDS;
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`护盾 ${n}`}>
      {Array.from({ length: SHIELDS }, (_, i) => (
        <Shield key={i} aria-hidden className={`size-5 ${i < n ? 'fill-cyan-300 text-cyan-300' : 'text-white/25'}`} />
      ))}
      {hud?.bubble && <span className="ml-1 text-xs text-cyan-200">+盾</span>}
    </span>
  );
}

/** The current question: a wave's, the 变脸大王's, or the word the 字阵母舰 wants built. */
function Prompt({ game, compact = false }: { game: ShooterGame; compact?: boolean }) {
  const q = game.question;
  const b = game.boss;
  const label = b ? `首领 · ${BOSS_NAME[b.kind]}` : `第 ${game.waveIndex + 1} 波 · ${WAVE_NAME[game.wave!.kind]}`;

  if (b?.kind === 'order') {
    const bw = game.bossWord;
    if (!bw) return null;
    const progress = b.progress;
    return (
      <div className="text-center">
        <p className="text-xs font-extrabold text-slate-700">{label} · 按顺序打出这个词语</p>
        <p lang="zh-CN" className={`font-black leading-tight ${compact ? 'text-base' : 'mt-1 text-xl'}`}>
          {bw.word.zh}
        </p>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <span className="text-sm font-bold text-slate-700">{bw.word.pinyin}</span>
          {[...bw.word.hanzi].map((c, i) => (
            <span
              key={i}
              lang="zh-CN"
              className={`grid place-items-center rounded-lg font-black ${compact ? 'size-8 text-xl' : 'size-11 text-2xl'} ${
                i < progress ? 'bg-slate-900 text-amber-300' : 'bg-white/60 text-slate-400'
              }`}
            >
              {i < progress ? c : '？'}
            </span>
          ))}
        </p>
      </div>
    );
  }
  if (!q) return <p className="text-center text-lg font-black">{label}</p>;

  const listen = q.kind === 'listen';
  return (
    <div className={`flex items-center justify-center gap-3 ${compact ? 'min-h-[3.5rem]' : 'flex-col text-center'}`}>
      {q.art && <WordArt id={q.art} className={compact ? 'size-11 shrink-0' : 'size-20'} />}
      <div className="min-w-0 text-center">
        <p className="text-xs font-extrabold text-slate-700">
          {label} · {q.ask}
        </p>
        {listen ? (
          <p className={`font-black ${compact ? 'text-xl' : 'mt-1 text-2xl'}`}>🔊 仔细听</p>
        ) : (
          <p lang="zh-CN" className={`font-black leading-tight ${q.kind === 'meaning' ? (compact ? 'text-lg' : 'mt-1 text-xl') : compact ? 'text-3xl' : 'mt-1 text-5xl'}`}>
            {q.main}
          </p>
        )}
      </div>
      {(q.kind === 'find' || listen) && q.speak && (
        <button
          type="button"
          aria-label="再听一次"
          onClick={() => speak(q.speak!)}
          className={`grid shrink-0 place-items-center rounded-full bg-slate-900 text-white active:scale-95 ${listen && !compact ? 'size-16' : 'size-11'}`}
        >
          <Volume2 className={listen && !compact ? 'size-8' : 'size-5'} aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Dots for the 4 waves and the boss. */
function Progress({ game }: { game: ShooterGame }) {
  const at = game.boss ? WAVES_PER_RUN : game.waveIndex;
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="mb-2 text-xs font-black text-white/50">任务进度</p>
      <ol className="flex items-center gap-1.5">
        {game.run.waves.map((w, i) => (
          <li
            key={i}
            title={WAVE_NAME[w.kind]}
            className={`flex-1 rounded-lg px-1 py-1.5 text-center text-[11px] font-black ${
              i < at ? 'bg-emerald-500/80' : i === at ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white/50'
            }`}
          >
            {WAVE_NAME[w.kind]}
          </li>
        ))}
        <li
          className={`flex-1 rounded-lg px-1 py-1.5 text-center text-[11px] font-black ${
            game.boss ? 'bg-rose-500 text-white' : 'bg-white/10 text-white/50'
          }`}
        >
          首领
        </li>
      </ol>
    </div>
  );
}

/** Words cleared in this run, newest first, with their sound. */
function WordLog({ game }: { game: ShooterGame }) {
  const items = [...game.log].reverse();
  return (
    <div className="rounded-2xl bg-white/10 p-4">
      <p className="mb-2 text-xs font-black text-white/50">打过的词语</p>
      {items.length === 0 ? (
        <p className="text-sm font-bold text-white/50">答对的词语会出现在这里。</p>
      ) : (
        <ul className="space-y-1.5">
          {items.map(({ word, clean }, i) => (
            <WordRow key={`${word.id}-${i}`} word={word} clean={clean} />
          ))}
        </ul>
      )}
    </div>
  );
}

function WordRow({ word, clean }: { word: Word; clean: boolean }) {
  return (
    <li className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2">
      <span lang="zh-CN" className="text-xl font-black">
        {word.hanzi}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-amber-200">{word.pinyin}</span>
        {word.zh && <span className="block truncate text-[11px] font-bold text-white/50">{word.zh}</span>}
      </span>
      {!clean && <span className="text-[11px] font-extrabold text-rose-200">有打错</span>}
      <button
        type="button"
        aria-label={`听「${word.hanzi}」的发音`}
        onClick={() => speak(word.hanzi)}
        className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15 hover:bg-white/25"
      >
        <Volume2 className="size-4" aria-hidden />
      </button>
    </li>
  );
}

// ---------- results ----------
function Over({ game, reward, onAgain, onMenu }: { game: ShooterGame; reward: RewardSummary | null; onAgain: () => void; onMenu: () => void }) {
  const btn = 'min-h-12 rounded-full px-5 font-extrabold active:scale-95';
  const words = [...new Map(game.asked.map((w) => [w.id, w])).values()];
  return (
    <div className="mx-auto max-w-md space-y-5 p-6 text-center">
      <span
        aria-hidden
        className={`mx-auto grid size-20 place-items-center rounded-full ${game.won ? 'bg-amber-300/20 text-amber-300' : 'bg-rose-500/20 text-rose-300'}`}
      >
        {game.won ? <PartyPopper className="size-11" strokeWidth={1.7} /> : <HeartCrack className="size-11" strokeWidth={1.7} />}
      </span>
      <h2 className="text-3xl font-black">{game.won ? `击败${BOSS_NAME[game.run.bossKind]}！` : '护盾用完了'}</h2>
      <Stars n={game.stars()} size="size-10" />
      <p className="text-sm font-bold text-white/60">没打错 +1 星 · 最多被击中 1 次 +1 星</p>
      <div className="grid grid-cols-4 gap-2">
        {[
          ['分数', game.score],
          ['答对', game.solved],
          ['打错', game.wrong],
          ['被击中', game.hitsTaken],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white/10 py-3">
            <div className="text-xs font-bold text-white/60">{label}</div>
            <div className="text-xl font-black tabular-nums">{value}</div>
          </div>
        ))}
      </div>
      {reward && <RewardPanel reward={reward} />}
      <ul className="space-y-1.5 text-left">
        {words.map((w) => (
          <li key={w.id} className="flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-2">
            <span lang="zh-CN" className="text-2xl font-black">
              {w.hanzi}
            </span>
            <span className="flex-1 font-bold text-amber-200">{w.pinyin}</span>
            {game.missedWords.has(w.id) && <span className="text-xs font-extrabold text-rose-200">已存进错题本</span>}
            <button
              type="button"
              aria-label={`听「${w.hanzi}」的发音`}
              onClick={() => speak(w.hanzi)}
              className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"
            >
              <Volume2 className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={onAgain} className={`${btn} bg-amber-300 text-slate-900`}>
          再出击一次
        </button>
        <button type="button" onClick={onMenu} className={`${btn} border-2 border-white/30 hover:bg-white/10`}>
          选择任务
        </button>
      </div>
    </div>
  );
}
