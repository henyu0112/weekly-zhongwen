import Matter from 'matter-js';
import { makeQuestions, type LevelDef, type Question } from './levels';

/**
 * Slingshot rules and physics, with no drawing or React.
 *
 * Everything stands perfectly still until a bird hits it, so nothing topples by
 * accident. The FIRST thing a bird touches decides the shot:
 *   the right enemy (or its shelter) -> that one is in play
 *   a wrong enemy (or its shelter) -> the bird bounces off, it stays up, and it
 *     counts as a wrong answer
 *   anything else (ground, wall) -> a miss
 * The pinyin signs are not part of the physics: each one floats upright above
 * its monster and follows it, so it can always be read.
 *
 * Simple levels: hitting the right enemy knocks its tower down at once.
 *
 * Fortress levels (shelters of wood, glass or stone) use different rules:
 *   any hut may be smashed: the first bird to touch a hut makes it come loose
 *   every monster has health; direct hits and falling blocks hurt it
 *   right monster out of health (or knocked away) -> answered
 *   a bird touching a wrong monster, or a wrong monster knocked out -> a mistake
 * Nothing changes colour until a monster is beaten, so hitting a hut doesn't
 * reveal whether it's the right one.
 */
export const W = 760;
export const H = 520;
export const GROUND = 470;
export const SLING = { x: 120, y: 335 };
const MAX_PULL = 92;
const MIN_PULL = 20;
/** Launch speed (world units per step) at full pull. */
const MAX_SPEED = 15.5;
const STEP = 1000 / 60;
/** What Matter's default gravity adds to a body's speed each step. */
const GRAVITY = 0.001 * STEP * STEP;

const BLOCK = { w: 62, h: 40 };
export const FACE_R = 26;
export const SIGN_W = 104;
const LINE_H = 42;
const PILLAR = { w: 16, h: 66 };
const ROOF = { w: 112, h: 16 };

export type BirdKind = 'normal' | 'heavy' | 'dash';
export type Material = 'wood' | 'glass' | 'stone';

export const BIRDS: Record<BirdKind, { r: number; density: number; power: number; name: string; tip: string }> = {
  normal: { r: 19, density: 0.004, power: 1, name: '小红', tip: '普通的小鸟，没有特别能力' },
  heavy: { r: 23, density: 0.012, power: 2.6, name: '重重鸟', tip: '又大又重，能撞碎石头' },
  dash: { r: 17, density: 0.004, power: 1.3, name: '冲冲鸟', tip: '飞行时点一下，向前冲刺' },
};

/** Health of each material. Stone barely notices anything but the heavy bird. */
export const MATERIAL_HP: Record<Material, number> = { glass: 5, wood: 12, stone: 30 };
export const ENEMY_HP = 14;
/** Impacts slower than this do no damage, so things resting on each other stay whole. */
const HARMLESS_SPEED = 1.5;
/** Falling blocks hurt less than birds. */
const DEBRIS_POWER = 0.8;
const STONE_RESIST = 0.25;
const DASH_SPEED = 22;

const { Bodies, Body, Composite, Engine, Events } = Matter;

export interface Piece {
  body: Matter.Body;
  kind: 'block' | 'face' | 'pillar' | 'roof';
  w: number;
  h: number;
  material?: Material;
  hp: number;
  maxHp: number;
}

export interface Tower {
  text: string;
  pieces: Piece[];
  /** active: a fortress that has been hit, now loose and taking damage. */
  state: 'up' | 'wrong' | 'active' | 'down';
  fortress: boolean;
  /** Holds the right answer. */
  right: boolean;
  /** Current sideways shake after a wrong hit. */
  shake: number;
  baseY: number[];
  offset: number;
  enemyStart: { x: number; y: number };
  /** The answer sign: its size, and how far above the monster's centre it floats. */
  sign: { w: number; h: number; dy: number };
}

export interface Burst {
  x: number;
  y: number;
  color: string;
  life: number;
  vx: number;
  vy: number;
}

export type LaunchEvent =
  | { type: 'launch'; kind: BirdKind }
  | { type: 'right'; question: Question }
  | { type: 'wrong'; question: Question; picked: string }
  | { type: 'miss' }
  | { type: 'hurt' }
  | { type: 'break'; material: Material }
  | { type: 'dash' }
  | { type: 'next' }
  | { type: 'over' };

export type Phase = 'aim' | 'fly' | 'settle' | 'pause' | 'over';

const MATERIAL_COLORS: Record<Material, string[]> = {
  wood: ['#d99a55', '#8f5a26', '#f3c48a'],
  glass: ['#bfeaff', '#7cc8f5', '#ffffff'],
  stone: ['#9aa4ae', '#5f6b78', '#cbd2d9'],
};

export class LauncherGame {
  readonly questions: Question[];
  readonly lineup: BirdKind[];
  index = 0;
  /** Birds launched so far. */
  launched = 0;
  wrong = 0;
  misses = 0;
  solved = 0;
  /** Words answered right without a wrong pick first, and words picked wrongly. */
  readonly cleanWords = new Set<string>();
  readonly missedWords = new Set<string>();
  phase: Phase = 'aim';
  won = false;

  /** Pull-back from the sling, in world units. */
  pull = { x: 0, y: 0 };
  bird: Matter.Body | null = null;
  birdKind: BirdKind = 'normal';
  dashed = false;
  towers: Tower[] = [];
  wall: { body: Matter.Body; w: number; h: number } | null = null;
  trail: { x: number; y: number }[] = [];
  bursts: Burst[] = [];
  time = 0;

  events: LaunchEvent[] = [];
  private engine = Engine.create();
  private pieceOf = new Map<number, { piece: Piece; tower: Tower }>();
  private acc = 0;
  private wait = 0;
  private after: (() => void) | null = null;
  private flying = 0;
  private still = 0;
  /** Simple levels: the bird has touched something this flight (only the first touch decides). */
  private touched = false;
  /** Fortress levels: the bird has hit a hut or monster this flight. */
  private hitHut = false;
  private topple: Tower | null = null;

  constructor(readonly level: LevelDef) {
    this.questions = makeQuestions(level);
    this.lineup = level.lineup ?? Array.from({ length: level.birds }, () => 'normal' as const);
    Composite.add(this.engine.world, [
      Bodies.rectangle(W / 2, GROUND + 60, W * 3, 120, { isStatic: true, label: 'ground' }),
    ]);
    if (level.wall) {
      const { x, height } = level.wall;
      const body = Bodies.rectangle(x, GROUND - height / 2, 34, height, { isStatic: true, label: 'wall' });
      this.wall = { body, w: 34, h: height };
      Composite.add(this.engine.world, body);
    }
    Events.on(this.engine, 'collisionStart', (e) => {
      for (const { bodyA, bodyB } of e.pairs) {
        if (bodyA === this.bird) this.touch(bodyB);
        else if (bodyB === this.bird) this.touch(bodyA);
        this.hurt(bodyA, bodyB);
        this.hurt(bodyB, bodyA);
      }
    });
    this.buildTowers();
  }

  get question(): Question {
    return this.questions[this.index];
  }

  /** Birds still waiting, the next one first. */
  get waiting(): BirdKind[] {
    return this.lineup.slice(this.launched);
  }

  get birds(): number {
    return this.lineup.length - this.launched;
  }

  // ---------- towers ----------
  private buildTowers(): void {
    for (const t of this.towers) for (const p of t.pieces) Composite.remove(this.engine.world, p.body);
    this.pieceOf.clear();
    this.towers = this.level.towers.map((spot, i) => {
      const text = this.question.options[i];
      const lines = text.split(' ').length;
      const shelter = this.level.shelters?.[i];
      const pieces: Piece[] = [];
      const add = (kind: Piece['kind'], x: number, y: number, w: number, h: number, material?: Material) => {
        const opts = {
          label: `${kind}-${i}`,
          restitution: kind === 'face' ? 0.35 : 0.15,
          friction: 0.7,
          density: material === 'stone' ? 0.003 : material === 'glass' ? 0.0008 : 0.0012,
        };
        const body = kind === 'face' ? Bodies.circle(x, y, w / 2, opts) : Bodies.rectangle(x, y, w, h, opts);
        // Made loose first, then frozen: Matter then remembers the real weight for when it's freed.
        Body.setStatic(body, true);
        const hp = kind === 'face' ? ENEMY_HP : material ? MATERIAL_HP[material] : Infinity;
        pieces.push({ body, kind, w, h, material, hp, maxHp: hp });
      };

      let y = GROUND;
      for (let b = 0; b < spot.blocks; b++, y -= BLOCK.h) {
        add('block', spot.x, y - BLOCK.h / 2, BLOCK.w, BLOCK.h, shelter ? 'stone' : undefined);
      }
      add('face', spot.x, y - FACE_R, FACE_R * 2, FACE_R * 2);
      if (shelter) {
        const off = FACE_R + 4 + PILLAR.w / 2;
        add('pillar', spot.x - off, y - PILLAR.h / 2, PILLAR.w, PILLAR.h, shelter);
        add('pillar', spot.x + off, y - PILLAR.h / 2, PILLAR.w, PILLAR.h, shelter);
        y -= PILLAR.h;
        add('roof', spot.x, y - ROOF.h / 2, ROOF.w, ROOF.h, shelter);
        y -= ROOF.h;
      } else {
        y -= FACE_R * 2;
      }
      const signH = LINE_H * lines + 12;
      const faceY = pieces.find((p) => p.kind === 'face')!.body.position.y;

      Composite.add(
        this.engine.world,
        pieces.map((p) => p.body),
      );
      const tower: Tower = {
        text,
        pieces,
        state: 'up',
        fortress: !!shelter,
        right: text === this.question.answer,
        shake: 0,
        baseY: pieces.map((p) => p.body.position.y),
        offset: 0,
        enemyStart: { ...pieces.find((p) => p.kind === 'face')!.body.position },
        sign: { w: SIGN_W, h: signH, dy: y - signH / 2 - faceY },
      };
      for (const piece of pieces) this.pieceOf.set(piece.body.id, { piece, tower });
      return tower;
    });
  }

  private moveTowers(): void {
    if (!this.level.moving) return;
    this.towers.forEach((t, i) => {
      if (t.state === 'down' || t.state === 'active') return;
      t.offset = -45 + 45 * Math.cos(this.time * 1.3 + i * 2.1);
      t.pieces.forEach((p, k) => Body.setPosition(p.body, { x: p.body.position.x, y: t.baseY[k] + t.offset }));
    });
  }

  // ---------- aiming ----------
  /** Pull the bird towards a point (world units). */
  aimAt(x: number, y: number): void {
    if (this.phase !== 'aim') return;
    let dx = x - SLING.x;
    let dy = y - SLING.y;
    const d = Math.hypot(dx, dy);
    if (d > MAX_PULL) {
      dx *= MAX_PULL / d;
      dy *= MAX_PULL / d;
    }
    this.pull = { x: dx, y: dy };
  }

  /** Keyboard aiming: change the angle (radians) and the strength (0–1). */
  nudge(angle: number, power: number): void {
    if (this.phase !== 'aim') return;
    const d = Math.hypot(this.pull.x, this.pull.y);
    const a = d > 1 ? Math.atan2(this.pull.y, this.pull.x) : Math.PI - 0.6;
    const len = Math.min(MAX_PULL, Math.max(MIN_PULL + 6, (d > 1 ? d : MAX_PULL * 0.8) + power * MAX_PULL));
    const next = a + angle;
    this.pull = { x: Math.cos(next) * len, y: Math.sin(next) * len };
  }

  get canLaunch(): boolean {
    return this.phase === 'aim' && Math.hypot(this.pull.x, this.pull.y) >= MIN_PULL && this.pull.x < 0;
  }

  private get launchVelocity() {
    return { x: (-this.pull.x / MAX_PULL) * MAX_SPEED, y: (-this.pull.y / MAX_PULL) * MAX_SPEED };
  }

  /** Points along the path the bird will take. */
  guide(): { x: number; y: number }[] {
    if (!this.canLaunch) return [];
    const v = this.launchVelocity;
    const p = { x: SLING.x + this.pull.x, y: SLING.y + this.pull.y };
    const out: { x: number; y: number }[] = [];
    for (let i = 1; i <= this.level.guide; i++) {
      v.y += GRAVITY;
      p.x += v.x;
      p.y += v.y;
      if (p.y > GROUND) break;
      if (i % 3 === 0) out.push({ ...p });
    }
    return out;
  }

  release(): void {
    if (!this.canLaunch) {
      this.pull = { x: 0, y: 0 };
      return;
    }
    const kind = this.waiting[0];
    const spec = BIRDS[kind];
    const bird = Bodies.circle(SLING.x + this.pull.x, SLING.y + this.pull.y, spec.r, {
      label: 'bird',
      restitution: 0.4,
      frictionAir: 0,
      friction: 0.5,
      density: spec.density,
    });
    Body.setVelocity(bird, this.launchVelocity);
    Composite.add(this.engine.world, bird);
    this.bird = bird;
    this.birdKind = kind;
    this.dashed = false;
    this.launched += 1;
    this.pull = { x: 0, y: 0 };
    this.trail = [];
    this.flying = 0;
    this.still = 0;
    this.touched = false;
    this.hitHut = false;
    this.phase = 'fly';
    this.events.push({ type: 'launch', kind });
  }

  /** The bird's special move, if it has one (tap while it flies). */
  ability(): void {
    if (this.phase !== 'fly' || !this.bird || this.birdKind !== 'dash' || this.dashed || this.touched || this.hitHut) return;
    this.dashed = true;
    // Shoot forward the way it is already heading, much faster.
    const { x, y } = this.bird.velocity;
    const speed = Math.hypot(x, y) || 1;
    Body.setVelocity(this.bird, { x: (x / speed) * DASH_SPEED, y: (y / speed) * DASH_SPEED });
    this.events.push({ type: 'dash' });
  }

  // ---------- what the bird hits ----------
  private touch(other: Matter.Body): void {
    if (this.phase !== 'fly') return;
    const hit = this.pieceOf.get(other.id);
    const tower = hit?.tower;
    if (this.level.shelters) return this.touchFortress(hit?.piece, tower);

    // Simple towers: the first touch decides, and only the enemy itself counts.
    if (this.touched) return;
    this.touched = true;
    if (!tower || hit.piece.kind !== 'face' || tower.state !== 'up') return this.miss();
    if (!tower.right) return this.wrongPick(tower);
    tower.state = 'down';
    // Freeing a simple tower mid-collision makes it jump, so do it next step.
    this.topple = tower;
    this.solve();
  }

  /** Fortresses: smash freely; only wrong monsters are a mistake. */
  private touchFortress(piece: Piece | undefined, tower: Tower | undefined): void {
    if (!piece || !tower) return; // ground or wall: keep rolling
    this.hitHut = true;
    if (tower.state === 'wrong' || tower.state === 'down') return;
    if (piece.kind === 'face' && !tower.right) return this.wrongPick(tower);
    if (tower.state === 'up') {
      // Let the bird's impact carry on into the hut.
      tower.state = 'active';
      for (const p of tower.pieces) Body.setStatic(p.body, false);
    }
  }

  private wrongPick(tower: Tower): void {
    this.missedWords.add(this.question.word.id);
    tower.state = 'wrong';
    tower.shake = 1;
    this.wrong += 1;
    this.events.push({ type: 'wrong', question: this.question, picked: tower.text });
    this.pauseFor(80, () => this.nextBird());
  }

  /** Damage to a piece of the active fortress when something hits it. */
  private hurt(target: Matter.Body, by: Matter.Body): void {
    const hit = this.pieceOf.get(target.id);
    if (!hit || hit.tower.state !== 'active' || hit.piece.hp === Infinity || hit.piece.hp <= 0) return;
    const speed = Math.hypot(target.velocity.x - by.velocity.x, target.velocity.y - by.velocity.y);
    if (speed < HARMLESS_SPEED) return;
    const fromBird = by === this.bird;
    let power = fromBird ? BIRDS[this.birdKind].power : DEBRIS_POWER;
    if (hit.piece.material === 'stone' && !(fromBird && this.birdKind === 'heavy')) power *= STONE_RESIST;
    hit.piece.hp -= (speed - HARMLESS_SPEED) * power;
    if (hit.piece.kind === 'face') {
      this.events.push({ type: 'hurt' });
      return;
    }
    if (hit.piece.hp <= 0) this.breakPiece(hit.piece, hit.tower);
  }

  private breakPiece(piece: Piece, tower: Tower): void {
    const { x, y } = piece.body.position;
    this.spray(x, y, MATERIAL_COLORS[piece.material ?? 'wood'], 14);
    Composite.remove(this.engine.world, piece.body);
    tower.pieces = tower.pieces.filter((p) => p !== piece);
    this.pieceOf.delete(piece.body.id);
    this.events.push({ type: 'break', material: piece.material ?? 'wood' });
  }

  private spray(x: number, y: number, colors: string[], n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 2 + Math.random() * 5;
      this.bursts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1, color: colors[i % colors.length] });
    }
  }

  /** A monster in a loose fortress is out of health or knocked away. */
  private checkEnemies(): void {
    for (const tower of this.towers) {
      const face = tower.pieces.find((p) => p.kind === 'face');
      if (tower.state !== 'active' || !face) continue;
      const moved = Math.hypot(face.body.position.x - tower.enemyStart.x, face.body.position.y - tower.enemyStart.y);
      if (face.hp > 0 && moved < 90) continue;
      face.hp = 0;
      this.spray(face.body.position.x, face.body.position.y, ['#2f9e8f', '#facc15', '#f97316'], 20);
      if (!tower.right) return this.wrongPick(tower);
      tower.state = 'down';
      return this.solve();
    }
  }

  private solve(): void {
    this.solved += 1;
    if (!this.missedWords.has(this.question.word.id)) this.cleanWords.add(this.question.word.id);
    this.events.push({ type: 'right', question: this.question });
    this.pauseFor(125, () => this.nextQuestion());
  }

  private collapse(t: Tower): void {
    const v = this.bird?.velocity ?? { x: 8, y: 0 };
    const push = Math.max(4, Math.min(10, Math.abs(v.x)));
    for (const p of t.pieces) {
      Body.setStatic(p.body, false);
      Body.setVelocity(p.body, { x: push * (0.4 + Math.random() * 0.5), y: -2 - Math.random() * 5 });
      Body.setAngularVelocity(p.body, (Math.random() - 0.3) * 0.25);
    }
  }

  private miss(): void {
    this.misses += 1;
    this.events.push({ type: 'miss' });
    this.pauseFor(45, () => this.nextBird());
  }

  private pauseFor(steps: number, then: () => void): void {
    this.phase = 'pause';
    this.wait = steps;
    this.after = then;
  }

  private removeBird(): void {
    if (this.bird) Composite.remove(this.engine.world, this.bird);
    this.bird = null;
  }

  private nextBird(): void {
    this.removeBird();
    if (this.birds <= 0) return this.end(false);
    this.phase = 'aim';
  }

  private nextQuestion(): void {
    this.removeBird();
    this.trail = [];
    if (this.index + 1 >= this.questions.length) return this.end(true);
    // Each question left needs at least one bird.
    if (this.birds <= 0) return this.end(false);
    this.index += 1;
    this.buildTowers();
    this.phase = 'aim';
    this.events.push({ type: 'next' });
  }

  private end(won: boolean): void {
    this.won = won;
    this.phase = 'over';
    this.events.push({ type: 'over' });
  }

  /** 3 stars = one bird per question. Each extra bird costs a star, down to 1. */
  stars(): number {
    if (!this.won) return 0;
    return Math.max(1, 3 - (this.launched - this.solved));
  }

  // ---------- time ----------
  update(dt: number): void {
    if (this.phase === 'over') return;
    this.acc = Math.min(this.acc + dt * 1000, STEP * 4);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      this.step();
    }
  }

  private step(): void {
    this.time += STEP / 1000;
    this.moveTowers();
    if (this.topple) {
      this.collapse(this.topple);
      this.topple = null;
    }
    Engine.update(this.engine, STEP);
    for (const t of this.towers) t.shake = Math.max(0, t.shake - 0.03);
    for (const b of this.bursts) {
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.3;
      b.life -= 0.025;
    }
    this.bursts = this.bursts.filter((b) => b.life > 0);
    if (this.phase === 'fly' || this.phase === 'settle') this.checkEnemies();

    if (this.phase === 'fly' && this.bird) {
      const { x, y } = this.bird.position;
      if (++this.flying % 3 === 0) this.trail.push({ x, y });
      const speed = Math.hypot(this.bird.velocity.x, this.bird.velocity.y);
      this.still = speed < 0.6 ? this.still + 1 : 0;
      const gone = x > W + 60 || x < -60;
      if (!this.level.shelters) {
        if (gone || this.flying > 420) this.miss();
        return;
      }
      // In a fortress the bird keeps rolling around; once it stops, let the blocks settle.
      if (gone || this.still > 40 || this.flying > 480) {
        if (!this.hitHut) return this.miss();
        this.removeBird();
        this.phase = 'settle';
        this.wait = 90;
      }
    } else if (this.phase === 'settle' && --this.wait <= 0) {
      this.nextBird();
    } else if (this.phase === 'pause' && --this.wait <= 0) {
      const then = this.after;
      this.after = null;
      then?.();
    }
  }

  destroy(): void {
    Events.off(this.engine, 'collisionStart');
    Composite.clear(this.engine.world, false);
    Engine.clear(this.engine);
  }
}
