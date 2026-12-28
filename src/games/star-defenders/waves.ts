import { WORDS, WORD_BY_ID, type Word } from '@/data/words';
import { LEVEL_GROUPS, type LevelGroupId } from '@/lib/levels';

/**
 * Questions for 汉字保卫战. Every run is generated at random: the wave types,
 * which enemy types appear, the boss and all the words. No level ever has to be
 * designed by hand; adding words to the word list adds variety automatically.
 */

export type GroupId = LevelGroupId;

export interface MissionDef {
  id: string;
  group: GroupId;
  title: string;
  sub: string;
  levels: [number, number];
}

const SUBS: Record<GroupId, string> = {
  lower: '子弹较慢，适合刚开始学',
  upper: '敌人更积极，会出现护甲怪',
  junior: '变形怪更多，首领更凶',
  senior: '最快的弹幕，首领会出成语',
};

/** One mission per level group. The id is where the best stars are saved. */
export const MISSIONS: MissionDef[] = LEVEL_GROUPS.map((g) => ({
  id: `run-${g.id}`,
  group: g.id,
  title: g.name.zh,
  sub: `${g.years.zh} · ${SUBS[g.id]}`,
  levels: g.levels,
}));

export type WaveKind = 'find' | 'listen' | 'meaning' | 'fill';
export const WAVE_NAME: Record<WaveKind, string> = { find: '认读音', listen: '听音', meaning: '看意思', fill: '填量词' };

/** Which enemy types join a wave. */
export interface WaveMods {
  /** Enemies with armor: the first hit only breaks the armor. */
  armored: number;
  /** Answer carriers that keep flipping their sign between the answer and a wrong word. */
  shifters: number;
  /** A supply ship flies past once; hitting it always drops a power-up. */
  supply: boolean;
}

/** One question: shoot what carries the answer. Used by waves and by the mask boss. */
export interface Question {
  kind: WaveKind;
  /** Short instruction above the question. */
  ask: string;
  /** The big text of the question (pinyin, a meaning or a sentence with a blank). Empty when listening. */
  main: string;
  art?: string;
  /** Read aloud when the question starts (only where it doesn't give the answer away). */
  speak?: string;
  /** The word the question is about: saved in the mistake book after a wrong shot. */
  word: Word;
  answer: string;
  wrong: string[];
  /** Shown on the "correct" card. */
  explain: string;
}

export interface Wave extends Question {
  mods: WaveMods;
}

export type BossKind = 'order' | 'mask';
export const BOSS_NAME: Record<BossKind, string> = { order: '字阵母舰', mask: '变脸大王' };

/** The 字阵母舰 is beaten by building words in order to break its shield. */
export interface BossWord {
  word: Word;
  decoys: string[];
}

export interface Run {
  def: MissionDef;
  waves: Wave[];
  bossKind: BossKind;
  /** 字阵母舰 words. */
  bossWords: BossWord[];
  /** 变脸大王 questions (answer + 3 wrong masks each). */
  masks: Question[];
}

export const WAVES_PER_RUN = 4;

const shuffle = <T>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const chars = (s: string) => [...s];
const toneless = (p: string) => p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const initial = (p: string) => /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/.exec(toneless(p))?.[0] ?? '';

/** Up to `n` different wrong options, the most confusable first. */
function distractors(target: Word, pool: Word[], n: number, score: (w: Word) => number): string[] {
  const seen = new Set([target.hanzi]);
  const ranked = shuffle(pool)
    .map((w) => ({ w, s: score(w) + Math.random() * 0.5 }))
    .sort((a, b) => b.s - a.s);
  const out: string[] = [];
  for (const { w } of ranked) {
    if (out.length >= n) break;
    if (seen.has(w.hanzi)) continue;
    seen.add(w.hanzi);
    out.push(w.hanzi);
  }
  return out;
}

/** Words of the mission's levels (not idioms). `below` also allows that many easier levels. */
function inLevels(def: MissionDef, below = 0): Word[] {
  return WORDS.filter((w) => w.level >= def.levels[0] - below && w.level <= def.levels[1] && w.pos !== 'idiom');
}

/**
 * Single characters for the pinyin and listening questions. Older groups have
 * few new single characters, so they also use earlier ones.
 */
function singles(def: MissionDef): Word[] {
  const below = def.group === 'lower' ? 0 : def.group === 'upper' ? 3 : 10;
  const pool = inLevels(def, below).filter((w) => chars(w.hanzi).length === 1);
  return pool.length >= 5 ? pool : WORDS.filter((w) => chars(w.hanzi).length === 1);
}

function soundAlike(word: Word, pool: Word[], n: number): string[] {
  const sound = toneless(word.pinyin);
  return distractors(word, pool, n, (w) => {
    const p = toneless(w.pinyin);
    // Same sound with another tone, then the same first sound, are the hardest to tell apart.
    if (p === sound) return 3;
    if (initial(w.pinyin) && initial(w.pinyin) === initial(word.pinyin)) return 2;
    if (p.slice(-2) === sound.slice(-2)) return 1;
    return 0;
  });
}

/** Pinyin (and a picture when there is one) → the character. */
function findQ(def: MissionDef, avoid: Set<string>, n: number): Question {
  const pool = singles(def);
  const fresh = pool.filter((w) => !avoid.has(w.id));
  const withArt = fresh.filter((w) => w.art);
  const word = pick(withArt.length && def.group === 'lower' ? withArt : fresh.length ? fresh : pool);
  avoid.add(word.id);
  return {
    kind: 'find',
    ask: '打中这个读音的字',
    main: word.pinyin,
    art: def.group === 'lower' ? word.art : undefined,
    speak: word.hanzi,
    word,
    answer: word.hanzi,
    wrong: soundAlike(word, pool, n),
    explain: word.zh ?? word.en,
  };
}

/** Voice only: nothing on screen gives the answer away. */
function listenQ(def: MissionDef, avoid: Set<string>, n: number): Question {
  const pool = singles(def);
  const fresh = pool.filter((w) => !avoid.has(w.id));
  const word = pick(fresh.length ? fresh : pool);
  avoid.add(word.id);
  return {
    kind: 'listen',
    ask: '听一听，打中你听到的字',
    main: '',
    speak: word.hanzi,
    word,
    answer: word.hanzi,
    // Different sounds only: two characters that sound the same can't be told apart by ear.
    wrong: soundAlike(word, pool.filter((w) => w.pinyin !== word.pinyin), n),
    explain: `${word.pinyin} · ${word.zh ?? word.en}`,
  };
}

/** A simple Chinese meaning → the word. */
function meaningQ(def: MissionDef, avoid: Set<string>, n: number): Question {
  const all = inLevels(def).filter((w) => w.zh && chars(w.hanzi).length <= 3);
  const fresh = all.filter((w) => !avoid.has(w.id));
  const twoChars = fresh.filter((w) => chars(w.hanzi).length === 2);
  const word = pick(twoChars.length ? twoChars : fresh.length ? fresh : all);
  avoid.add(word.id);
  const len = chars(word.hanzi).length;
  const wrong = distractors(
    word,
    inLevels(def, 1).filter((w) => chars(w.hanzi).length <= 3),
    n,
    (w) => {
      let s = 0;
      if (w.pos === word.pos) s += 2;
      if (word.topic && w.topic === word.topic) s += 2;
      if (chars(w.hanzi).length === len) s += 1;
      // Sharing a character makes it a trap you have to read carefully.
      if (chars(w.hanzi).some((c) => word.hanzi.includes(c))) s += 1.5;
      return s;
    },
  );
  return {
    kind: 'meaning',
    ask: '哪个词语是这个意思？',
    main: word.zh!,
    word,
    answer: word.hanzi,
    wrong,
    explain: `${word.pinyin} · ${word.en}`,
  };
}

/**
 * Fill in the measure word. `also` lists other measure words that would
 * also be acceptable, so they are never used as wrong answers.
 * DRAFT: a teacher should check these pairs.
 */
const MEASURE_SENTENCES: { m: string; noun: string; also?: string[] }[] = [
  { m: '本', noun: '书' },
  { m: '张', noun: '纸' },
  { m: '件', noun: '衣服' },
  { m: '辆', noun: '汽车' },
  { m: '朵', noun: '花', also: ['支'] },
  { m: '棵', noun: '树' },
  { m: '双', noun: '鞋', also: ['只'] },
  { m: '条', noun: '鱼', also: ['只'] },
  { m: '只', noun: '猫', also: ['个'] },
  { m: '条', noun: '裤子' },
  { m: '艘', noun: '船', also: ['条', '只'] },
  { m: '座', noun: '山' },
  { m: '支', noun: '笔', also: ['枝'] },
  { m: '片', noun: '叶子' },
  { m: '群', noun: '羊', also: ['只', '个', '头'] },
  { m: '串', noun: '葡萄', also: ['个', '颗', '粒'] },
];

function fillQ(def: MissionDef, avoid: Set<string>, n: number): Question {
  const measures = WORDS.filter((w) => w.pos === 'measure' && w.level <= def.levels[1] + 1);
  const known = new Set(measures.map((w) => w.hanzi));
  const usable = MEASURE_SENTENCES.filter((s) => known.has(s.m) && !avoid.has(`${s.m}${s.noun}`));
  // Prefer the measure words of this group; older groups get the harder ones.
  const near = usable.filter((s) => (WORD_BY_ID[s.m]?.level ?? 99) >= def.levels[0] - 2);
  const s = pick(near.length ? near : usable.length ? usable : MEASURE_SENTENCES.filter((x) => known.has(x.m)));
  avoid.add(`${s.m}${s.noun}`);
  const word = WORD_BY_ID[s.m];
  const banned = new Set([s.m, ...(s.also ?? [])]);
  const wrong = shuffle(measures.filter((w) => !banned.has(w.hanzi)).map((w) => w.hanzi)).slice(0, n);
  return {
    kind: 'fill',
    ask: '填上正确的量词',
    main: `一 ___ ${s.noun}`,
    word,
    answer: s.m,
    wrong,
    explain: `一${s.m}${s.noun}`,
  };
}

const MAKERS: Record<WaveKind, (def: MissionDef, avoid: Set<string>, n: number) => Question> = {
  find: findQ,
  listen: listenQ,
  meaning: meaningQ,
  fill: fillQ,
};

/** Random wave types: never the same type twice in a row, at most twice per run. */
function waveKinds(listen: boolean): WaveKind[] {
  const kinds: WaveKind[] = listen ? ['find', 'listen', 'meaning', 'fill'] : ['find', 'meaning', 'fill'];
  for (let tries = 0; tries < 50; tries++) {
    const out: WaveKind[] = [];
    while (out.length < WAVES_PER_RUN) out.push(pick(kinds));
    const fine =
      out.every((k, i) => k !== out[i - 1]) && kinds.every((k) => out.filter((x) => x === k).length <= 2);
    if (fine) return out;
  }
  return shuffle([...kinds, ...kinds]).slice(0, WAVES_PER_RUN);
}

/** Waves get busier as the run goes on; older groups see the new enemy types sooner. */
function waveMods(def: MissionDef, i: number): WaveMods {
  const step = i + (def.group === 'lower' ? 0 : def.group === 'upper' ? 1 : 2);
  const roll = (max: number) => Math.floor(Math.random() * (max + 1));
  return {
    armored: step < 1 ? 0 : Math.min(3, roll(step)),
    shifters: step < 2 ? 0 : Math.min(2, 1 + roll(step >= 4 ? 1 : 0)),
    supply: Math.random() < 0.55,
  };
}

/** Boss words: 2–3 characters with a meaning to read; idioms for secondary school. */
function bossWords(def: MissionDef, avoid: Set<string>, n: number): BossWord[] {
  const senior = def.group === 'junior' || def.group === 'senior';
  const all = WORDS.filter(
    (w) =>
      w.level >= def.levels[0] &&
      w.level <= def.levels[1] &&
      w.zh &&
      (senior && w.pos === 'idiom' ? true : w.pos !== 'idiom' && [2, 3].includes(chars(w.hanzi).length)),
  );
  const fresh = shuffle(all.filter((w) => !avoid.has(w.id)));
  const chosen = (fresh.length >= n ? fresh : shuffle(all)).slice(0, n);
  const charPool = [...new Set(inLevels(def, 2).flatMap((w) => chars(w.hanzi)))];
  return chosen.map((word) => {
    avoid.add(word.id);
    const own = new Set(chars(word.hanzi));
    const decoys = chars(word.hanzi).length >= 4 ? 3 : def.group === 'lower' ? 3 : 4;
    return { word, decoys: shuffle(charPool.filter((c) => !own.has(c))).slice(0, decoys) };
  });
}

export function makeRun(def: MissionDef, opts: { listen: boolean }): Run {
  const avoid = new Set<string>();
  const waves = waveKinds(opts.listen).map((kind, i) => ({
    ...MAKERS[kind](def, avoid, 4),
    mods: waveMods(def, i),
  }));
  const bossKind: BossKind = Math.random() < 0.5 ? 'order' : 'mask';
  const maskKinds: WaveKind[] = opts.listen ? ['find', 'listen', 'meaning'] : ['find', 'meaning'];
  return {
    def,
    waves,
    bossKind,
    bossWords: bossKind === 'order' ? bossWords(def, avoid, 5) : [],
    masks: bossKind === 'mask' ? Array.from({ length: 8 }, () => MAKERS[pick(maskKinds)](def, avoid, 3)) : [],
  };
}
