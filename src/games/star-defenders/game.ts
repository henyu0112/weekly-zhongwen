import type { Word } from '@/data/words';
import { makeRun, type BossKind, type BossWord, type MissionDef, type Question, type Run, type Wave } from './waves';

/**
 * 汉字保卫战 game logic, without any drawing (see draw.ts).
 * World is a portrait 480 × 720 board on every device, so a run plays the same
 * on a phone and a computer; wide screens show side panels instead.
 */
export const W = 480;
export const H = 720;
export const SHIP_Y = 650;
const SHIP_TOP = 540;
const SHIP_BOTTOM = 690;
const SHIP_SPEED = 320;
const SHIP_R = 15;

const FIRE_COOLDOWN = 0.26;
const BULLET_SPEED = 660;
export const SHIELDS = 3;
const INVINCIBLE = 1.6;

/** Enemies per wave that carry the answer. */
const CARRIERS = 3;
const ENEMY_H = 54;
const CLEAR_PAUSE = 2.2;
const INTRO = 1.4;
export const FLIP_TIME = 0.3;
const SUPPLY_Y = 62;

/** 字阵母舰 */
export const BOSS_HP = 20;
const BOSS_OPEN = 6;
export const CORE_R = 34;
const PIECE_R = 25;
/** 变脸大王: one mask answered right = one hit. */
export const MASK_HP = 5;
const MASK_H = 52;
const MASK_SWAP = 0.7;
const MASK_BETWEEN = 1.3;

export type PowerKind = 'shield' | 'spread' | 'slow' | 'scan';
export const POWER_NAME: Record<PowerKind, string> = { shield: '护盾', spread: '散射', slow: '慢动作', scan: '扫描' };
export const POWER_CHAR: Record<PowerKind, string> = { shield: '盾', spread: '散', slow: '慢', scan: '探' };
const POWER_TIME: Record<Exclude<PowerKind, 'shield'>, number> = { spread: 8, slow: 5, scan: 5 };

/** Speeds per level group. Younger players get slower bullets, fewer dives and slower tricks. */
const TUNING = {
  lower: { enemyBullet: 135, fireMin: 3.2, fireMax: 5.5, diveEvery: 5.5, diveSpeed: 170, bossFire: 2.8, bossBullet: 130, shiftTime: 2.8, maskShuffle: 5.5 },
  upper: { enemyBullet: 170, fireMin: 2.5, fireMax: 4.4, diveEvery: 4, diveSpeed: 210, bossFire: 2.2, bossBullet: 160, shiftTime: 2.4, maskShuffle: 4.5 },
  junior: { enemyBullet: 190, fireMin: 2.2, fireMax: 3.9, diveEvery: 3.4, diveSpeed: 235, bossFire: 1.9, bossBullet: 180, shiftTime: 2.1, maskShuffle: 3.8 },
  senior: { enemyBullet: 210, fireMin: 1.9, fireMax: 3.5, diveEvery: 3, diveSpeed: 255, bossFire: 1.7, bossBullet: 195, shiftTime: 1.9, maskShuffle: 3.2 },
};
type Tuning = (typeof TUNING)['lower'];

export interface Enemy {
  id: number;
  kind: 'word' | 'supply';
  /** One sign, or two for a shapeshifter (it flips between them). */
  texts: string[];
  show: number;
  /** Carries the answer (on one of its sides): needed to clear the wave. */
  carrier: boolean;
  armor: number;
  slotX: number;
  slotY: number;
  x: number;
  y: number;
  w: number;
  state: 'enter' | 'hold' | 'dive' | 'leave' | 'fly' | 'dead';
  t: number;
  delay: number;
  angry: boolean;
  fireIn: number;
  shiftIn: number;
  /** Counts down while the sign spins round to its other side. */
  flip: number;
  diveFrom?: { x: number; y: number; tx: number };
  flash: number;
}

export interface Piece {
  char: string;
  angle: number;
  broken: boolean;
  flash: number;
  x: number;
  y: number;
}

export interface Mask {
  text: string;
  correct: boolean;
  slot: number;
  from: number;
  broken: boolean;
  flash: number;
  x: number;
  y: number;
  w: number;
}

export interface Boss {
  kind: BossKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  phase: 'enter' | 'shield' | 'open' | 'fight' | 'between' | 'dying';
  t: number;
  fireIn: number;
  pattern: number;
  flash: number;
  // 字阵母舰
  openLeft: number;
  wordIndex: number;
  progress: number;
  pieces: Piece[];
  spin: number;
  // 变脸大王
  qIndex: number;
  masks: Mask[];
  shuffleIn: number;
  /** 0→1 while two masks change places; 1 when still. */
  swap: number;
  face: number;
  betweenLeft: number;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Drop {
  x: number;
  y: number;
  kind: PowerKind;
  t: number;
}
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
export interface Float {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export type GameEvent =
  | { type: 'wave'; index: number }
  | { type: 'boss'; kind: BossKind }
  | { type: 'question'; q: Question }
  | { type: 'shoot' }
  | { type: 'hit'; text: string }
  | { type: 'armor' }
  | { type: 'supply' }
  | { type: 'wrong'; picked: string }
  | { type: 'hurt' }
  | { type: 'block' }
  | { type: 'power'; kind: PowerKind }
  | { type: 'clear'; q: Question }
  | { type: 'bossWord'; word: Word }
  | { type: 'bossHit' }
  | { type: 'over'; won: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const shuffle = <T>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** Back and front rows sway in opposite directions. */
const rowDir = (e: { slotY: number }) => (e.slotY > 150 ? -1 : 1);
export const textWidth = (text: string) => 34 + [...text].length * 26;

/** Where each of the 4 masks sits round the 变脸大王. */
export function maskSlot(b: { x: number; y: number }, slot: number) {
  const x = b.x + (slot - 1.5) * 100;
  const y = b.y + 128 - (slot === 0 || slot === 3 ? 34 : 0);
  return { x, y };
}

export class ShooterGame {
  readonly run: Run;
  readonly tune: Tuning;
  phase: 'intro' | 'fight' | 'clear' | 'boss' | 'over' = 'intro';
  paused = false;
  /** -1 while the boss is up. */
  waveIndex = 0;
  phaseLeft = INTRO;
  time = 0;
  waveTime = 0;

  ship = { x: W / 2, y: SHIP_Y, shields: SHIELDS, invincible: 0, bubble: false, tilt: 0 };
  move = { x: 0, y: 0 };
  firing = false;
  private cooldown = 0;
  powers: Record<Exclude<PowerKind, 'shield'>, number> = { spread: 0, slow: 0, scan: 0 };

  enemies: Enemy[] = [];
  shots: Shot[] = [];
  enemyShots: Shot[] = [];
  drops: Drop[] = [];
  sparks: Spark[] = [];
  floats: Float[] = [];
  boss: Boss | null = null;
  private nextId = 1;
  private diveIn = 0;
  private supplyIn = Infinity;

  score = 0;
  combo = 0;
  bestCombo = 0;
  wrong = 0;
  hitsTaken = 0;
  solved = 0;
  won = false;
  /** Words answered without a wrong shot, and words to save in the mistake book. */
  cleanWords = new Set<string>();
  missedWords = new Set<string>();
  /** Every word the run asked about, in order, for the results list. */
  asked: Word[] = [];
  /** Words cleared so far, for the word log beside the board. */
  log: { word: Word; clean: boolean }[] = [];
  private mistake = false;

  events: GameEvent[] = [];

  constructor(def: MissionDef, opts: { listen: boolean }) {
    this.run = makeRun(def, opts);
    this.tune = TUNING[def.group];
    this.startWave(0);
  }

  get wave(): Wave | null {
    return this.waveIndex >= 0 ? this.run.waves[this.waveIndex] : null;
  }
  /** The question on screen: the wave's, or the 变脸大王's current one. */
  get question(): Question | null {
    if (this.wave) return this.wave;
    const b = this.boss;
    return b?.kind === 'mask' && b.phase !== 'dying' ? this.run.masks[b.qIndex % this.run.masks.length] : null;
  }
  get bossWord(): BossWord | null {
    const b = this.boss;
    return b?.kind === 'order' ? this.run.bossWords[b.wordIndex % this.run.bossWords.length] : null;
  }
  get bossChars(): string[] {
    return [...(this.bossWord?.word.hanzi ?? '')];
  }
  /** Is this enemy showing the right answer at this moment? */
  isCorrect(e: Enemy): boolean {
    return e.kind === 'word' && e.texts[e.show] === this.wave?.answer;
  }

  stars(): number {
    if (!this.won) return 0;
    return 1 + (this.wrong === 0 ? 1 : 0) + (this.hitsTaken <= 1 ? 1 : 0);
  }

  // ---------- waves ----------
  private startWave(i: number) {
    this.waveIndex = i;
    this.waveTime = 0;
    this.mistake = false;
    this.phase = 'intro';
    this.phaseLeft = INTRO;
    this.diveIn = this.tune.diveEvery + 2;
    const wave = this.run.waves[i];
    this.supplyIn = wave.mods.supply ? rand(3, 9) : Infinity;
    this.asked.push(wave.word);

    const shifters = Math.min(wave.mods.shifters, CARRIERS - 1);
    const signs: { texts: string[]; carrier: boolean }[] = [
      ...Array.from({ length: CARRIERS }, (_, k) =>
        k < shifters
          ? { texts: [wave.answer, wave.wrong[k % wave.wrong.length]], carrier: true }
          : { texts: [wave.answer], carrier: true },
      ),
      ...wave.wrong.map((text) => ({ texts: [text], carrier: false })),
    ];
    // Shuffle so the right answers are never in the same places.
    const list = shuffle(signs);
    const armored = new Set(shuffle(list.map((_, n) => n)).slice(0, wave.mods.armored));
    const rows = list.length > 4 ? 2 : 1;
    const perRow = Math.ceil(list.length / rows);
    this.enemies = list.map((s, n) => {
      const row = Math.floor(n / perRow);
      const inRow = row === rows - 1 ? list.length - perRow * row : perRow;
      const col = n % perRow;
      const gap = W / (inRow + 1.2);
      // Rows sit half a step apart and sway in opposite directions (see updateWave),
      // so an answer in the back row is never hidden behind the same enemy for long.
      const slotX = W / 2 + (col - (inRow - 1) / 2) * gap + (row % 2 ? gap * 0.25 : -gap * 0.25);
      const slotY = 120 + row * 105;
      return {
        id: this.nextId++,
        kind: 'word',
        texts: s.texts,
        show: s.texts.length > 1 ? Math.floor(Math.random() * 2) : 0,
        carrier: s.carrier,
        armor: armored.has(n) ? 1 : 0,
        slotX,
        slotY,
        x: slotX,
        y: -60,
        w: Math.max(...s.texts.map(textWidth)),
        state: 'enter',
        t: 0,
        delay: n * 0.09,
        angry: false,
        fireIn: rand(this.tune.fireMin, this.tune.fireMax) + 1.5,
        shiftIn: this.tune.shiftTime * rand(0.6, 1.2),
        flip: 0,
        flash: 0,
      } satisfies Enemy;
    });
    this.events.push({ type: 'wave', index: i });
  }

  private spawnSupply() {
    const left = Math.random() < 0.5;
    this.enemies.push({
      id: this.nextId++,
      kind: 'supply',
      texts: ['补给'],
      show: 0,
      carrier: false,
      armor: 0,
      // For the supply ship, slotX is its direction of travel.
      slotX: left ? 1 : -1,
      slotY: SUPPLY_Y,
      x: left ? -50 : W + 50,
      y: SUPPLY_Y,
      w: 76,
      state: 'fly',
      t: 0,
      delay: 0,
      angry: false,
      fireIn: Infinity,
      shiftIn: Infinity,
      flip: 0,
      flash: 0,
    });
  }

  private startBoss() {
    const kind = this.run.bossKind;
    this.waveIndex = -1;
    this.phase = 'boss';
    this.enemies = [];
    this.boss = {
      kind,
      x: W / 2,
      y: -120,
      hp: kind === 'order' ? BOSS_HP : MASK_HP,
      maxHp: kind === 'order' ? BOSS_HP : MASK_HP,
      phase: 'enter',
      t: 0,
      fireIn: 3,
      pattern: 0,
      flash: 0,
      openLeft: 0,
      wordIndex: 0,
      progress: 0,
      pieces: [],
      spin: 0,
      qIndex: 0,
      masks: [],
      shuffleIn: 0,
      swap: 1,
      face: 0,
      betweenLeft: 0,
    };
    if (kind === 'order') this.setBossWord(0);
    else this.setMaskQuestion(0);
    this.events.push({ type: 'boss', kind });
  }

  private setBossWord(index: number) {
    const b = this.boss!;
    b.wordIndex = index;
    b.progress = 0;
    const bw = this.bossWord!;
    this.asked.push(bw.word);
    this.mistake = false;
    const all = shuffle([...bw.word.hanzi, ...bw.decoys]);
    b.pieces = all.map((char, n) => ({ char, angle: (n / all.length) * Math.PI * 2, broken: false, flash: 0, x: b.x, y: b.y }));
  }

  private setMaskQuestion(index: number) {
    const b = this.boss!;
    b.qIndex = index;
    const q = this.question!;
    this.asked.push(q.word);
    this.mistake = false;
    const options = shuffle([{ text: q.answer, correct: true }, ...q.wrong.slice(0, 3).map((text) => ({ text, correct: false }))]);
    b.masks = options.map((o, slot) => ({ ...o, slot, from: slot, broken: false, flash: 0, ...maskSlot(b, slot), w: textWidth(o.text) + 8 }));
    b.swap = 1;
    b.shuffleIn = this.tune.maskShuffle;
    if (b.phase !== 'enter') this.events.push({ type: 'question', q });
  }

  // ---------- input ----------
  private fire() {
    const s = this.ship;
    const angles = this.powers.spread > 0 ? [-0.22, 0, 0.22] : [0];
    for (const a of angles) {
      this.shots.push({ x: s.x + a * 30, y: s.y - 20, vx: Math.sin(a) * BULLET_SPEED, vy: -Math.cos(a) * BULLET_SPEED });
    }
    this.cooldown = FIRE_COOLDOWN;
    this.events.push({ type: 'shoot' });
  }

  /** Relative drag: moves the ship by the same distance the finger moved. */
  dragBy(dx: number, dy: number) {
    if (this.phase === 'over' || this.paused) return;
    this.ship.x = clamp(this.ship.x + dx, 20, W - 20);
    this.ship.y = clamp(this.ship.y + dy, SHIP_TOP, SHIP_BOTTOM);
    this.ship.tilt = clamp(dx / 8, -1, 1);
  }

  // ---------- update ----------
  update(dt: number) {
    if (this.paused || this.phase === 'over') {
      this.fadeEffects(dt);
      return;
    }
    this.time += dt;
    const slow = this.powers.slow > 0 ? 0.45 : 1;
    for (const k of Object.keys(this.powers) as (keyof typeof this.powers)[]) this.powers[k] = Math.max(0, this.powers[k] - dt);

    this.updateShip(dt);
    this.updateShots(dt);
    this.updateEnemyShots(dt * slow);
    this.updateDrops(dt);
    if (this.boss) this.updateBoss(dt, slow);
    else this.updateWave(dt, slow);
    this.fadeEffects(dt);
  }

  private updateShip(dt: number) {
    const s = this.ship;
    if (this.move.x || this.move.y) {
      s.x = clamp(s.x + this.move.x * SHIP_SPEED * dt, 20, W - 20);
      s.y = clamp(s.y + this.move.y * SHIP_SPEED * dt, SHIP_TOP, SHIP_BOTTOM);
      s.tilt += (this.move.x - s.tilt) * Math.min(1, dt * 10);
    } else s.tilt *= Math.max(0, 1 - dt * 6);
    s.invincible = Math.max(0, s.invincible - dt);
    this.cooldown -= dt;
    if (this.firing && this.phase !== 'clear' && this.cooldown <= 0) this.fire();
  }

  private updateShots(dt: number) {
    for (const b of this.shots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.shots = this.shots.filter((b) => b.y > -20 && b.x > -20 && b.x < W + 20 && !this.shotHits(b));
  }

  /** Returns true when the shot is used up. */
  private shotHits(b: Shot): boolean {
    if (this.boss) return this.boss.kind === 'order' ? this.shotHitsOrder(b) : this.shotHitsMask(b);
    for (const e of this.enemies) {
      if (e.state === 'dead' || e.state === 'leave' || e.y < 20) continue;
      if (Math.abs(b.x - e.x) > e.w / 2 || Math.abs(b.y - e.y) > ENEMY_H / 2) continue;
      if (e.kind === 'supply') this.hitSupply(e);
      else if (this.isCorrect(e)) {
        if (e.armor > 0) {
          e.armor--;
          e.flash = 0.15;
          this.burst(b.x, b.y, '#cbd5e1', 14, 170);
          this.floats.push({ x: e.x, y: e.y - 26, text: '护甲碎了！', color: '#e2e8f0', life: 0.9 });
          this.events.push({ type: 'armor' });
        } else this.killEnemy(e);
      } else if (!e.angry) this.wrongEnemy(e);
      else this.burst(b.x, b.y, '#fca5a5', 4, 80);
      return true;
    }
    return false;
  }

  private hitSupply(e: Enemy) {
    e.state = 'dead';
    this.score += 200;
    this.burst(e.x, e.y, '#fde047', 26, 220);
    this.floats.push({ x: e.x, y: e.y - 20, text: '+200 补给！', color: '#fde047', life: 1 });
    this.dropPower(e.x, e.y);
    this.events.push({ type: 'supply' });
  }

  private dropPower(x: number, y: number) {
    const kinds: PowerKind[] = this.ship.shields < SHIELDS ? ['shield', 'shield', 'spread', 'slow', 'scan'] : ['shield', 'spread', 'slow', 'scan'];
    this.drops.push({ x, y, kind: kinds[Math.floor(Math.random() * kinds.length)], t: 0 });
  }

  private killEnemy(e: Enemy) {
    e.state = 'dead';
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    // Shapeshifters and armored enemies are worth more.
    const points = (e.texts.length > 1 ? 200 : 100) * (1 + Math.floor(this.combo / 5));
    this.score += points;
    this.burst(e.x, e.y, '#fde047', 22, 220);
    this.burst(e.x, e.y, '#67e8f9', 10, 140);
    this.floats.push({ x: e.x, y: e.y - 20, text: `+${points}`, color: '#fde047', life: 0.9 });
    this.events.push({ type: 'hit', text: e.texts[e.show] });
    if (Math.random() < 0.25) this.dropPower(e.x, e.y);
    if (this.enemies.every((x) => !x.carrier || x.state === 'dead')) this.clearWave();
  }

  private wrongEnemy(e: Enemy) {
    e.angry = true;
    e.flash = 0.5;
    e.fireIn = Math.min(e.fireIn, 0.6);
    this.wrong++;
    this.combo = 0;
    this.mistake = true;
    this.missedWords.add(this.wave!.word.id);
    this.floats.push({ x: e.x, y: e.y - 24, text: '错了！', color: '#f87171', life: 1.1 });
    this.burst(e.x, e.y, '#f87171', 12, 160);
    // An angry enemy comes straight at you.
    if (e.state === 'hold') this.startDive(e);
    this.events.push({ type: 'wrong', picked: e.texts[e.show] });
  }

  private answered(q: { word: Word }) {
    this.solved++;
    if (!this.mistake) this.cleanWords.add(q.word.id);
    this.log.push({ word: q.word, clean: !this.mistake });
  }

  private clearWave() {
    const wave = this.wave!;
    this.answered(wave);
    this.phase = 'clear';
    this.phaseLeft = CLEAR_PAUSE;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      e.state = 'leave';
      e.t = 0;
    }
    // Clear the air so the pause is really a pause.
    for (const s of this.enemyShots) this.burst(s.x, s.y, '#f0abfc', 3, 60);
    this.enemyShots = [];
    this.events.push({ type: 'clear', q: wave });
  }

  private startDive(e: Enemy) {
    e.state = 'dive';
    e.t = 0;
    e.diveFrom = { x: e.x, y: e.y, tx: clamp(this.ship.x + rand(-40, 40), 40, W - 40) };
  }

  private updateWave(dt: number, slow: number) {
    this.waveTime += dt;
    if (this.phase === 'intro') {
      this.phaseLeft -= dt;
      if (this.phaseLeft <= 0) this.phase = 'fight';
    }
    if (this.phase === 'clear') {
      this.phaseLeft -= dt;
      if (this.phaseLeft <= 0) {
        if (this.waveIndex + 1 < this.run.waves.length) this.startWave(this.waveIndex + 1);
        else this.startBoss();
        return;
      }
    }
    const sway = Math.sin(this.time * 0.7) * 30;
    if (this.phase === 'fight') {
      const holding = this.enemies.filter((e) => e.state === 'hold');
      this.diveIn -= dt * slow;
      if (this.diveIn <= 0 && holding.length) {
        this.startDive(holding[Math.floor(Math.random() * holding.length)]);
        this.diveIn = this.tune.diveEvery;
      }
      this.supplyIn -= dt;
      if (this.supplyIn <= 0) {
        this.supplyIn = Infinity;
        this.spawnSupply();
      }
    }
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      if (e.state === 'dead') continue;
      const edt = dt * slow;
      e.t += edt;
      // Shapeshifters spin their sign round to the other word every few seconds.
      if (e.texts.length > 1 && e.state !== 'leave') {
        if (e.flip > 0) {
          const before = e.flip;
          e.flip = Math.max(0, e.flip - edt);
          if (before > FLIP_TIME / 2 && e.flip <= FLIP_TIME / 2) e.show = 1 - e.show;
        } else {
          e.shiftIn -= edt;
          if (e.shiftIn <= 0) {
            e.flip = FLIP_TIME;
            e.shiftIn = this.tune.shiftTime * rand(0.85, 1.15);
          }
        }
      }
      if (e.state === 'fly') {
        e.x += 115 * edt * e.slotX;
        e.y = SUPPLY_Y + Math.sin(this.time * 4) * 5;
        if (e.x < -70 || e.x > W + 70) e.state = 'dead';
        continue;
      }
      if (e.state === 'enter') {
        const p = ease((e.t - e.delay) / 1.1);
        e.x = e.slotX + sway * rowDir(e) * p + (1 - p) * (e.slotX < W / 2 ? -80 : 80);
        e.y = -60 + (e.slotY + 60) * p;
        if (p >= 1) e.state = 'hold';
      } else if (e.state === 'hold') {
        e.x = e.slotX + sway * rowDir(e);
        e.y = e.slotY + Math.sin(this.time * 2 + e.id) * 4;
      } else if (e.state === 'dive') {
        const d = e.diveFrom!;
        const speed = this.tune.diveSpeed * (e.angry ? 1.25 : 1);
        const dist = H + 80 - d.y;
        const p = (e.t * speed) / dist;
        e.y = d.y + dist * p;
        e.x = d.x + (d.tx - d.x) * ease(p * 1.4) + Math.sin(p * Math.PI * 3) * 30;
        if (p >= 1) {
          // Loop round and come back in from the top.
          e.state = 'enter';
          e.t = 0;
          e.delay = 0;
        }
        this.touchShip(e.x, e.y, e.w / 2 - 6, ENEMY_H / 2 - 6);
      } else if (e.state === 'leave') {
        e.y -= 420 * dt;
        if (e.y < -80) e.state = 'dead';
      }
      if (this.phase === 'fight' && (e.state === 'hold' || e.state === 'dive') && e.y > 40) {
        e.fireIn -= edt;
        if (e.fireIn <= 0) {
          this.enemyFire(e);
          e.fireIn = rand(this.tune.fireMin, this.tune.fireMax) * (e.angry ? 0.45 : 1);
        }
      }
    }
  }

  private enemyFire(e: Enemy) {
    const v = this.tune.enemyBullet;
    if (e.angry) this.aimed(e.x, e.y + 20, v * 1.1, [0]);
    else this.enemyShots.push({ x: e.x, y: e.y + 20, vx: 0, vy: v });
  }

  private aimed(x: number, y: number, v: number, offsets: number[]) {
    const base = Math.atan2(this.ship.y - y, this.ship.x - x);
    for (const off of offsets) this.enemyShots.push({ x, y, vx: Math.cos(base + off) * v, vy: Math.sin(base + off) * v });
  }

  private updateEnemyShots(dt: number) {
    for (const b of this.enemyShots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.enemyShots = this.enemyShots.filter((b) => {
      if (b.y > H + 20 || b.y < -40 || b.x < -20 || b.x > W + 20) return false;
      return !this.touchShip(b.x, b.y, 5, 5);
    });
  }

  /** Something touched the ship? Returns true if it hit (the bullet is used up). */
  private touchShip(x: number, y: number, rx: number, ry: number): boolean {
    const s = this.ship;
    if (Math.abs(x - s.x) > rx + SHIP_R - 3 || Math.abs(y - s.y) > ry + SHIP_R - 1) return false;
    if (s.invincible > 0 || this.phase === 'over') return false;
    if (s.bubble) {
      s.bubble = false;
      s.invincible = 0.8;
      this.burst(s.x, s.y, '#67e8f9', 18, 180);
      this.events.push({ type: 'block' });
      return true;
    }
    s.shields--;
    s.invincible = INVINCIBLE;
    this.hitsTaken++;
    this.combo = 0;
    this.burst(s.x, s.y, '#fb923c', 26, 230);
    this.events.push({ type: 'hurt' });
    if (s.shields <= 0) this.end(false);
    return true;
  }

  private updateDrops(dt: number) {
    for (const d of this.drops) {
      d.t += dt;
      d.y += 95 * dt;
      d.x += Math.sin(d.t * 3) * 20 * dt;
    }
    this.drops = this.drops.filter((d) => {
      if (d.y > H + 20) return false;
      if (Math.hypot(d.x - this.ship.x, d.y - this.ship.y) > 34) return true;
      if (d.kind === 'shield') {
        if (this.ship.shields < SHIELDS) this.ship.shields++;
        else this.ship.bubble = true;
      } else this.powers[d.kind] = POWER_TIME[d.kind];
      this.floats.push({ x: d.x, y: d.y - 20, text: POWER_NAME[d.kind], color: '#a5f3fc', life: 1 });
      this.events.push({ type: 'power', kind: d.kind });
      return false;
    });
  }

  // ---------- bosses ----------
  private updateBoss(dt: number, slow: number) {
    const b = this.boss!;
    b.t += dt;
    b.flash = Math.max(0, b.flash - dt);
    if (b.phase === 'enter') {
      b.y = -120 + 270 * ease(b.t / 2);
      if (b.t >= 2) {
        b.y = 150;
        b.phase = b.kind === 'order' ? 'shield' : 'fight';
        if (b.kind === 'mask') this.events.push({ type: 'question', q: this.question! });
      }
    } else if (b.phase !== 'dying') {
      b.x = W / 2 + Math.sin(b.t * 0.45) * (b.kind === 'order' ? 50 : 20);
      b.y = 150 + Math.sin(b.t * 0.9) * 8;
    }
    if (b.phase === 'dying') {
      if (Math.random() < dt * 14) this.burst(b.x + rand(-90, 90), b.y + rand(-40, 40), Math.random() < 0.5 ? '#fde047' : '#fb923c', 14, 200);
      if (b.t > 2.2) this.end(true);
      return;
    }
    if (b.kind === 'order') this.updateOrder(b, dt, slow);
    else this.updateMask(b, dt, slow);
  }

  private updateOrder(b: Boss, dt: number, slow: number) {
    b.spin += dt * 0.22 * slow;
    for (const p of b.pieces) {
      p.flash = Math.max(0, p.flash - dt);
      const a = p.angle + b.spin;
      p.x = b.x + Math.cos(a) * 178;
      p.y = b.y + 18 + Math.sin(a) * 108;
    }
    if (b.phase === 'open') {
      b.openLeft -= dt;
      if (b.openLeft <= 0) {
        b.phase = 'shield';
        this.setBossWord(b.wordIndex + 1);
        b.fireIn = 1.5;
      }
    }
    if (b.phase === 'shield') {
      b.fireIn -= dt * slow;
      if (b.fireIn <= 0) {
        this.orderFire(b);
        b.fireIn = this.tune.bossFire;
      }
    }
  }

  private orderFire(b: Boss) {
    const v = this.tune.bossBullet;
    b.pattern++;
    if (b.pattern % 2) {
      // Fan of five.
      for (let k = -2; k <= 2; k++) {
        const a = Math.PI / 2 + k * 0.28;
        this.enemyShots.push({ x: b.x, y: b.y + 40, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
      }
    } else this.aimed(b.x, b.y + 40, v * 1.15, [-0.12, 0, 0.12]);
  }

  private updateMask(b: Boss, dt: number, slow: number) {
    // Masks follow the boss, and slide along an arc when two of them change places.
    if (b.swap < 1) b.swap = Math.min(1, b.swap + (dt * slow) / MASK_SWAP);
    for (const m of b.masks) {
      m.flash = Math.max(0, m.flash - dt);
      const to = maskSlot(b, m.slot);
      if (m.from === m.slot || b.swap >= 1) {
        m.x = to.x;
        m.y = to.y;
        continue;
      }
      const from = maskSlot(b, m.from);
      const p = ease(b.swap);
      // One mask passes above, the other below, so they never cover each other.
      const lift = Math.sin(Math.PI * p) * 46 * (m.slot > m.from ? -1 : 1);
      m.x = from.x + (to.x - from.x) * p;
      m.y = from.y + (to.y - from.y) * p + lift;
    }
    if (b.swap >= 1) for (const m of b.masks) m.from = m.slot;

    if (b.phase === 'between') {
      b.betweenLeft -= dt;
      if (b.betweenLeft <= 0) {
        b.phase = 'fight';
        this.setMaskQuestion(b.qIndex + 1);
      }
      return;
    }
    // Every few seconds two masks change places.
    b.shuffleIn -= dt * slow;
    if (b.shuffleIn <= 0 && b.swap >= 1) {
      const alive = b.masks.filter((m) => !m.broken);
      if (alive.length >= 2) {
        const [m1, m2] = shuffle(alive);
        [m1.slot, m2.slot] = [m2.slot, m1.slot];
        b.swap = 0;
      }
      b.shuffleIn = this.tune.maskShuffle * rand(0.8, 1.2);
    }
    b.fireIn -= dt * slow;
    if (b.fireIn <= 0) {
      this.maskFire(b);
      b.fireIn = this.tune.bossFire;
    }
  }

  private maskFire(b: Boss) {
    const v = this.tune.bossBullet;
    b.pattern++;
    if (b.pattern % 2) {
      // A ring with a gap: find the gap and slip through.
      const n = 14;
      const gap = Math.floor(Math.random() * n);
      const turn = Math.random() * Math.PI;
      for (let k = 0; k < n; k++) {
        if (k === gap || k === (gap + 1) % n) continue;
        const a = turn + (k / n) * Math.PI * 2;
        this.enemyShots.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * v * 0.8, vy: Math.sin(a) * v * 0.8 });
      }
    } else this.aimed(b.x, b.y + 50, v * 1.1, [-0.18, 0, 0.18]);
  }

  private shotHitsMask(s: Shot): boolean {
    const b = this.boss!;
    if (b.phase === 'enter' || b.phase === 'dying') return false;
    if (b.phase === 'fight') {
      for (const m of b.masks) {
        if (m.broken || Math.abs(s.x - m.x) > m.w / 2 || Math.abs(s.y - m.y) > MASK_H / 2) continue;
        this.hitMask(b, m);
        return true;
      }
    }
    // The face blocks shots.
    if (Math.hypot(s.x - b.x, s.y - b.y) < 78) {
      this.burst(s.x, s.y, '#fecaca', 3, 60);
      return true;
    }
    return false;
  }

  private hitMask(b: Boss, m: Mask) {
    if (m.correct) {
      m.broken = true;
      const q = this.question!;
      this.answered(q);
      b.hp--;
      b.flash = 0.3;
      b.face++;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      this.score += 300;
      this.burst(m.x, m.y, '#fde047', 26, 230);
      this.floats.push({ x: m.x, y: m.y - 28, text: '+300', color: '#fde047', life: 1 });
      for (const o of b.masks) if (!o.broken) this.burst(o.x, o.y, '#fca5a5', 8, 120);
      b.masks = [];
      this.enemyShots = [];
      this.events.push({ type: 'clear', q });
      if (b.hp <= 0) {
        b.phase = 'dying';
        b.t = 0;
        b.masks = [];
        this.score += 1000;
      } else {
        b.phase = 'between';
        b.betweenLeft = MASK_BETWEEN;
      }
    } else if (m.flash <= 0) {
      // A wrong mask: it turns red for a moment and the boss fires back.
      this.wrong++;
      this.combo = 0;
      this.mistake = true;
      this.missedWords.add(this.question!.word.id);
      m.flash = 1.2;
      this.floats.push({ x: m.x, y: m.y - 30, text: '错了！', color: '#f87171', life: 1.1 });
      this.aimed(b.x, b.y + 50, this.tune.bossBullet * 1.1, [-0.25, 0, 0.25]);
      this.events.push({ type: 'wrong', picked: m.text });
    }
  }

  private shotHitsOrder(s: Shot): boolean {
    const b = this.boss!;
    if (b.phase === 'enter' || b.phase === 'dying') return false;
    if (b.phase === 'shield') {
      for (const p of b.pieces) {
        if (p.broken || Math.hypot(s.x - p.x, s.y - p.y) > PIECE_R) continue;
        this.hitPiece(b, p);
        return true;
      }
    }
    if (Math.hypot(s.x - b.x, s.y - b.y) < CORE_R + 4) {
      if (b.phase === 'open') {
        b.hp--;
        b.flash = 0.12;
        this.score += 50;
        this.burst(s.x, s.y, '#fde047', 8, 160);
        this.events.push({ type: 'bossHit' });
        if (b.hp <= 0) {
          b.phase = 'dying';
          b.t = 0;
          b.pieces = [];
          this.enemyShots = [];
          this.score += 1000;
        }
      } else this.burst(s.x, s.y, '#a5f3fc', 4, 80);
      return true;
    }
    // The hull blocks shots too.
    if (Math.abs(s.x - b.x) < 120 && Math.abs(s.y - b.y) < 34) {
      this.burst(s.x, s.y, '#a5f3fc', 3, 60);
      return true;
    }
    return false;
  }

  private hitPiece(b: Boss, p: Piece) {
    const target = this.bossChars;
    if (p.char === target[b.progress]) {
      p.broken = true;
      b.progress++;
      this.score += 150;
      this.burst(p.x, p.y, '#67e8f9', 16, 180);
      this.events.push({ type: 'hit', text: p.char });
      if (b.progress >= target.length) {
        const word = this.bossWord!.word;
        this.answered({ word });
        b.phase = 'open';
        b.openLeft = BOSS_OPEN;
        for (const q of b.pieces) if (!q.broken) this.burst(q.x, q.y, '#c4b5fd', 8, 120);
        b.pieces = [];
        this.enemyShots = [];
        this.events.push({ type: 'bossWord', word });
      }
    } else if (p.flash <= 0) {
      // Wrong piece: the boss fires back. Progress is kept, because pieces cross
      // each other's paths and young players should not lose everything to one stray shot.
      // A piece that was just hit stays red for a moment and absorbs follow-up shots for free.
      this.wrong++;
      this.combo = 0;
      this.mistake = true;
      this.missedWords.add(this.bossWord!.word.id);
      p.flash = 1.2;
      this.floats.push({ x: p.x, y: p.y - 26, text: '不是这个字！', color: '#f87171', life: 1.1 });
      this.orderFire(b);
      this.events.push({ type: 'wrong', picked: p.char });
    }
  }

  // ---------- effects ----------
  private burst(x: number, y: number, color: string, n: number, speed: number) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      const max = rand(0.35, 0.8);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color, size: rand(1.5, 3.5) });
    }
  }

  private fadeEffects(dt: number) {
    for (const p of this.sparks) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - dt * 2;
      p.vy *= 1 - dt * 2;
      p.life -= dt;
    }
    this.sparks = this.sparks.filter((p) => p.life > 0);
    for (const f of this.floats) {
      f.y -= 40 * dt;
      f.life -= dt;
    }
    this.floats = this.floats.filter((f) => f.life > 0);
  }

  private end(won: boolean) {
    if (this.phase === 'over') return;
    this.won = won;
    this.phase = 'over';
    this.firing = false;
    if (won) this.score += this.ship.shields * 200;
    this.events.push({ type: 'over', won });
  }
}
