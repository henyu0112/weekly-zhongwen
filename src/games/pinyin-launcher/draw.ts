import { BIRDS, ENEMY_HP, GROUND, H, SLING, W, type BirdKind, type LauncherGame, type Material, type Piece, type Tower } from './game';

type Ctx = CanvasRenderingContext2D;
const FONT = '"Segoe UI", system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

function circle(ctx: Ctx, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- shop themes (slots launch.sky and launch.sling) ----------
export interface SkyTheme {
  top: string;
  bottom: string;
  cloud: string;
  hill: string;
  grass: string;
  dirt: string;
  /** Aiming dots and the flight trail, readable on this sky. */
  dots: string;
  trail: string;
  night?: boolean;
  snow?: boolean;
}

export const SKIES: Record<string, SkyTheme> = {
  'sky.day': { top: '#7cc8f5', bottom: '#e3f6ff', cloud: 'rgba(255,255,255,0.8)', hill: '#a5d8a0', grass: '#6dbf5b', dirt: '#9a6b43', dots: 'rgba(15,29,58,0.65)', trail: 'rgba(255,255,255,0.85)' },
  'sky.sunset': { top: '#f97350', bottom: '#ffd9a3', cloud: 'rgba(255,236,210,0.75)', hill: '#d6936a', grass: '#7fae5b', dirt: '#8a5a3c', dots: 'rgba(60,20,10,0.6)', trail: 'rgba(255,250,235,0.9)' },
  'sky.snow': { top: '#a9cbe8', bottom: '#f4f9ff', cloud: 'rgba(255,255,255,0.9)', hill: '#e6eff7', grass: '#ffffff', dirt: '#8c9aa8', dots: 'rgba(15,29,58,0.6)', trail: 'rgba(80,110,150,0.6)', snow: true },
  'sky.night': { top: '#0b1533', bottom: '#2c3e75', cloud: 'rgba(255,255,255,0.18)', hill: '#2b4a5a', grass: '#3c7a55', dirt: '#4d3828', dots: 'rgba(255,255,255,0.75)', trail: 'rgba(253,224,71,0.8)', night: true },
};

export interface SlingTheme {
  frame: string;
  band: string;
  /** Bamboo-style rings on the frame. */
  rings?: string;
}

export const SLINGS: Record<string, SlingTheme> = {
  'sling.wood': { frame: '#7a4a24', band: '#4a2c17' },
  'sling.bamboo': { frame: '#86b33f', band: '#3f5a1a', rings: '#5b7f22' },
  'sling.jade': { frame: '#2fae8f', band: '#14532d', rings: '#a7f3d0' },
  'sling.gold': { frame: '#e0a82e', band: '#7c2d12', rings: '#fff1b8' },
};

export const skyTheme = (id?: string) => SKIES[id ?? ''] ?? SKIES['sky.day'];
export const slingTheme = (id?: string) => SLINGS[id ?? ''] ?? SLINGS['sling.wood'];

// Fixed star and snowflake spots, so they don't flicker.
const SPECKS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 173) % W, y: (i * 97) % (GROUND - 120), r: 1 + (i % 3) * 0.6 }));

export function background(ctx: Ctx, t: SkyTheme) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, t.top);
  sky.addColorStop(1, t.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (t.night) {
    for (const p of SPECKS) circle(ctx, p.x, p.y, p.r, 'rgba(255,255,255,0.8)');
    circle(ctx, 640, 80, 30, '#fef3c7');
    circle(ctx, 652, 72, 26, t.top);
  }
  for (const [x, y, s] of [[150, 80, 1], [430, 55, 0.8], [650, 110, 1.1]] as const) {
    for (const [dx, dy, r] of [[-28, 6, 18], [0, -4, 26], [30, 6, 20]] as const) {
      circle(ctx, x + dx * s, y + dy * s, r * s, t.cloud);
    }
  }
  if (t.snow) for (const p of SPECKS) circle(ctx, (p.x + 37) % W, (p.y + 60) % GROUND, p.r + 0.6, 'rgba(255,255,255,0.9)');
  ctx.fillStyle = t.hill;
  ctx.beginPath();
  ctx.moveTo(0, GROUND);
  ctx.quadraticCurveTo(160, 330, 330, GROUND - 40);
  ctx.quadraticCurveTo(520, 340, W, GROUND - 50);
  ctx.lineTo(W, GROUND);
  ctx.fill();
  ctx.fillStyle = t.grass;
  ctx.fillRect(0, GROUND, W, 14);
  ctx.fillStyle = t.dirt;
  ctx.fillRect(0, GROUND + 14, W, H);
}

function wall(ctx: Ctx, game: LauncherGame) {
  if (!game.wall) return;
  const { body, w, h } = game.wall;
  const x = body.position.x - w / 2;
  const y = body.position.y - h / 2;
  ctx.fillStyle = '#8d99a6';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5f6b78';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  for (let row = 1; row * 25 < h; row++) {
    ctx.beginPath();
    ctx.moveTo(x, y + row * 25);
    ctx.lineTo(x + w, y + row * 25);
    const mid = x + (row % 2 ? w * 0.35 : w * 0.65);
    ctx.moveTo(mid, y + (row - 1) * 25);
    ctx.lineTo(mid, y + row * 25);
    ctx.stroke();
  }
}

// ---------- birds ----------
const BIRD_LOOK: Record<BirdKind, { body: string; dark: string; belly: string }> = {
  normal: { body: '#e2463c', dark: '#a8231b', belly: '#ffe9d6' },
  heavy: { body: '#5b4b8a', dark: '#3b2f63', belly: '#d9d2f2' },
  dash: { body: '#f2b705', dark: '#c27c0e', belly: '#fff6cc' },
};

/** A bird, drawn at its own centre. */
export function drawBird(ctx: Ctx, kind: BirdKind, x: number, y: number, angle: number, scale = 1) {
  const r = BIRDS[kind].r;
  const look = BIRD_LOOK[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = look.dark;
  ctx.beginPath();
  ctx.moveTo(-r + 3, 0);
  ctx.lineTo(-r - 11, -8);
  ctx.lineTo(-r - 9, 6);
  ctx.fill();
  if (kind === 'dash') {
    // speed streaks
    ctx.strokeStyle = 'rgba(194,124,14,0.6)';
    ctx.lineWidth = 2.5;
    for (const dy of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(-r - 4, dy);
      ctx.lineTo(-r - 16, dy);
      ctx.stroke();
    }
  }
  circle(ctx, 0, 0, r, look.body);
  ctx.fillStyle = look.belly;
  ctx.beginPath();
  ctx.ellipse(3, r * 0.42, r * 0.58, r * 0.47, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.dark;
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, 2, r * 0.42, r * 0.26, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.moveTo(r - 4, -4);
  ctx.lineTo(r + 10, 1);
  ctx.lineTo(r - 4, 5);
  ctx.fill();
  circle(ctx, r * 0.42, -r * 0.32, 5.5, '#fff');
  circle(ctx, r * 0.42 + 1.5, -r * 0.32, 2.6, '#0f1d3a');
  if (kind === 'heavy') {
    // stern brow
    ctx.strokeStyle = '#1e1538';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r * 0.62);
    ctx.lineTo(r * 0.72, -r * 0.48);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- towers and fortresses ----------
const MATERIAL_LOOK: Record<Material, { fill: string; edge: string; alpha?: number }> = {
  wood: { fill: '#d99a55', edge: '#8f5a26' },
  glass: { fill: '#bfeaff', edge: '#4aa3d6', alpha: 0.75 },
  stone: { fill: '#9aa4ae', edge: '#4b5563' },
};

function block(ctx: Ctx, p: Piece) {
  const look = MATERIAL_LOOK[p.material ?? 'wood'];
  ctx.globalAlpha = look.alpha ?? 1;
  ctx.fillStyle = look.fill;
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = look.edge;
  ctx.lineWidth = 3;
  ctx.strokeRect(-p.w / 2 + 1.5, -p.h / 2 + 1.5, p.w - 3, p.h - 3);
  if (p.material === 'glass') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-p.w / 2 + 5, p.h / 2 - 6);
    ctx.lineTo(Math.min(p.w / 2 - 5, -p.w / 2 + 16), -p.h / 2 + 5);
    ctx.stroke();
  } else if (p.w > 30 && p.h > 30 && p.material !== 'stone') {
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-p.w / 2 + 6, -5);
    ctx.lineTo(p.w / 2 - 6, -5);
    ctx.moveTo(-p.w / 2 + 6, 7);
    ctx.lineTo(p.w / 2 - 6, 7);
    ctx.stroke();
  }
  // Cracks show how damaged it is.
  const damage = p.hp === Infinity ? 0 : 1 - p.hp / p.maxHp;
  if (damage > 0.25) {
    ctx.strokeStyle = 'rgba(30,20,10,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-p.w * 0.25, -p.h / 2);
    ctx.lineTo(0, 0);
    ctx.lineTo(-p.w * 0.1, p.h * 0.3);
    if (damage > 0.6) {
      ctx.moveTo(0, 0);
      ctx.lineTo(p.w * 0.3, p.h * 0.1);
      ctx.lineTo(p.w * 0.2, p.h / 2);
    }
    ctx.stroke();
  }
}

/** Colours of the little 年兽 (Nian beast), and a grey version once it's ruled out. */
const NIAN = {
  normal: { mane: '#f97316', maneDark: '#c2410c', face: '#2fae9c', faceDark: '#1d7f72', horn: '#facc15' },
  wrong: { mane: '#9ca3af', maneDark: '#6b7280', face: '#cbd5e1', faceDark: '#94a3b8', horn: '#e5e7eb' },
};

/** The enemy: a cheeky little 年兽 with a flame mane, golden horns and two fangs. */
function enemy(ctx: Ctx, p: Piece, t: Tower, time: number, i: number) {
  const r = p.w / 2;
  const c = t.state === 'wrong' ? NIAN.wrong : NIAN.normal;
  const out = t.state === 'down' || p.hp <= 0;
  const hurt = t.fortress && p.hp < ENEMY_HP && !out;
  const bob = t.state === 'up' ? Math.sin(time * 3 + i) * 0.06 : 0;
  ctx.save();
  ctx.rotate(bob);

  // Flame-shaped mane behind the head.
  ctx.fillStyle = c.maneDark;
  ctx.beginPath();
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const rr = k % 2 ? r * 1.02 : r * 1.25;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.fill();
  circle(ctx, 0, 0, r * 1.02, c.mane);

  // Horns.
  for (const s of [-1, 1]) {
    ctx.fillStyle = c.horn;
    ctx.beginPath();
    ctx.moveTo(s * r * 0.3, -r * 0.62);
    ctx.quadraticCurveTo(s * r * 0.75, -r * 1.35, s * r * 0.92, -r * 1.12);
    ctx.quadraticCurveTo(s * r * 0.7, -r * 0.85, s * r * 0.62, -r * 0.48);
    ctx.fill();
  }

  // Face, cheeks and a little gold mark on the forehead.
  circle(ctx, 0, r * 0.08, r * 0.78, c.face);
  ctx.fillStyle = c.faceDark;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.5, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  if (t.state !== 'wrong') {
    circle(ctx, -r * 0.5, r * 0.2, r * 0.12, 'rgba(251,113,133,0.7)');
    circle(ctx, r * 0.5, r * 0.2, r * 0.12, 'rgba(251,113,133,0.7)');
  }
  ctx.fillStyle = c.horn;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.62);
  ctx.lineTo(r * 0.1, -r * 0.45);
  ctx.lineTo(0, -r * 0.3);
  ctx.lineTo(-r * 0.1, -r * 0.45);
  ctx.fill();

  // Eyes: dizzy when beaten, squinting when hurt, blinking now and then.
  const blink = t.state === 'up' && Math.sin(time * 1.7 + i * 2) > 0.985;
  for (const s of [-1, 1]) {
    const ex = s * r * 0.3;
    const ey = -r * 0.08;
    if (out) {
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4);
      ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex + 4, ey - 4);
      ctx.lineTo(ex - 4, ey + 4);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.2, blink ? 1 : hurt ? r * 0.1 : r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!blink) circle(ctx, ex + s * 1, ey + 1, r * 0.1, '#1e1b4b');
    // Mischievous brows.
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex - s * r * 0.2, ey - r * (hurt ? 0.22 : 0.34));
    ctx.lineTo(ex + s * r * 0.18, ey - r * 0.26);
    ctx.stroke();
  }

  // Nose, mouth and two fangs.
  circle(ctx, 0, r * 0.3, r * 0.08, '#1e1b4b');
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (out || hurt) ctx.arc(0, r * 0.68, r * 0.2, Math.PI + 0.4, -0.4);
  else ctx.arc(0, r * 0.38, r * 0.22, 0.35, Math.PI - 0.35);
  ctx.stroke();
  if (!out) {
    ctx.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * r * 0.15, r * 0.55);
      ctx.lineTo(s * r * 0.08, r * 0.7);
      ctx.lineTo(s * r * 0.02, r * 0.57);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The answer, always upright, floating above its monster. */
function sign(ctx: Ctx, t: Tower, x: number, y: number) {
  const p = t.sign;
  ctx.save();
  ctx.translate(x, y + p.dy);
  // Only turns green once the monster is beaten, so a hit hut gives nothing away.
  const right = t.state === 'down';
  const wrong = t.state === 'wrong';
  ctx.fillStyle = right ? '#bbf7d0' : wrong ? '#fecaca' : '#fffdf5';
  ctx.strokeStyle = right ? '#16a34a' : wrong ? '#dc2626' : '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-p.w / 2 + 2, -p.h / 2 + 2, p.w - 4, p.h - 4, 12);
  ctx.fill();
  ctx.stroke();

  const lines = t.text.split(' ');
  let size = 38;
  ctx.font = `800 ${size}px ${FONT}`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > p.w - 16) size *= (p.w - 16) / widest;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = wrong ? '#991b1b' : '#0f1d3a';
  lines.forEach((l, k) => ctx.fillText(l, 0, (k - (lines.length - 1) / 2) * 40 + 1));
  ctx.restore();
}

function tower(ctx: Ctx, t: Tower, time: number, i: number) {
  const dx = t.shake > 0 ? Math.sin(t.shake * 40) * 7 * t.shake : 0;
  ctx.save();
  ctx.translate(dx, 0);

  // Lift under a moving tower.
  if (t.offset < -1 && t.state !== 'down') {
    const x = t.pieces[0].body.position.x;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x - 9, GROUND + t.offset, 18, -t.offset);
    ctx.fillRect(x - 34, GROUND + t.offset - 2, 68, 7);
  }

  for (const p of t.pieces) {
    ctx.save();
    ctx.translate(p.body.position.x, p.body.position.y);
    ctx.rotate(p.body.angle);
    if (p.kind === 'face') enemy(ctx, p, t, time, i);
    else block(ctx, p);
    ctx.restore();
  }

  // The sign follows the monster but never tilts, and is drawn last so blocks can't hide it.
  const face = t.pieces.find((p) => p.kind === 'face');
  if (face) sign(ctx, t, face.body.position.x, face.body.position.y);

  // Monster health, once its fortress has been hit (shown the same for right and wrong ones).
  if (t.fortress && face && t.state === 'active') {
    const { x, y } = face.body.position;
    const left = Math.max(0, face.hp / ENEMY_HP);
    ctx.fillStyle = 'rgba(15,23,42,0.75)';
    ctx.fillRect(x - 28, y + 32, 56, 9);
    ctx.fillStyle = left > 0.5 ? '#22c55e' : left > 0.25 ? '#f59e0b' : '#ef4444';
    ctx.fillRect(x - 26, y + 34, 52 * left, 5);
  }
  ctx.restore();
}

/** The slingshot's Y-shaped frame. */
export function slingFrame(ctx: Ctx, t: SlingTheme) {
  const { x, y } = SLING;
  ctx.lineCap = 'round';
  ctx.strokeStyle = t.frame;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(x, GROUND);
  ctx.lineTo(x, y + 52);
  ctx.lineTo(x + 24, y - 8);
  ctx.moveTo(x, y + 52);
  ctx.lineTo(x - 24, y - 8);
  ctx.stroke();
  if (t.rings) {
    ctx.strokeStyle = t.rings;
    ctx.lineWidth = 3;
    for (const ry of [y + 70, y + 100, y + 125]) {
      ctx.beginPath();
      ctx.moveTo(x - 8, ry);
      ctx.lineTo(x + 8, ry);
      ctx.stroke();
    }
  }
}

function sling(ctx: Ctx, game: LauncherGame, t: SlingTheme) {
  const { x, y } = SLING;
  const waiting = game.waiting;
  const held = game.phase === 'aim' && waiting.length > 0;
  const bx = x + game.pull.x;
  const by = y + game.pull.y;
  const band = (tipX: number) => {
    ctx.strokeStyle = t.band;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(tipX, y - 8);
    if (held) ctx.lineTo(bx - 8, by + 4);
    else ctx.lineTo(x, y + 6);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  band(x + 24);
  slingFrame(ctx, t);
  if (held) {
    const pulled = game.pull.x !== 0 || game.pull.y !== 0;
    drawBird(ctx, waiting[0], bx, by, pulled ? Math.atan2(-game.pull.y, -game.pull.x) : 0);
  }
  band(x - 24);
  // Birds still waiting their turn, the next one nearest the sling.
  const queue = waiting.slice(held ? 1 : 0);
  queue.forEach((kind, i) => drawBird(ctx, kind, 92 - i * 26, GROUND - 13, 0, 0.6));
}

export function drawScene(ctx: Ctx, game: LauncherGame, skins: { sky?: string; sling?: string } = {}) {
  const sky = skyTheme(skins.sky);
  background(ctx, sky);
  wall(ctx, game);
  game.towers.forEach((t, i) => tower(ctx, t, game.time, i));
  game.trail.forEach((p) => circle(ctx, p.x, p.y, 3, sky.trail));
  const dots = game.guide();
  dots.forEach((p, i) => circle(ctx, p.x, p.y, 5.5 - (i / dots.length) * 3, sky.dots));
  sling(ctx, game, slingTheme(skins.sling));
  if (game.bird) drawBird(ctx, game.birdKind, game.bird.position.x, game.bird.position.y, game.bird.angle);
  for (const b of game.bursts) {
    ctx.globalAlpha = Math.max(0, b.life);
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x - 3, b.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
}
