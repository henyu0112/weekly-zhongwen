import { CORE_R, FLIP_TIME, H, POWER_CHAR, W, type Boss, type Enemy, type ShooterGame } from './game';
import { laserSkin, shipSkin, skySkin, type DefenseSkin, type LaserSkin, type ShipSkin, type SkySkin } from './skins';

/** Drawing for 汉字保卫战. Everything is drawn with shapes, so no image files are needed. */
const FONT = '"Segoe UI", system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

/** Background stars: fixed positions, scrolled by time. */
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 157.3) % W,
  y: (i * 263.7) % H,
  z: 0.3 + ((i * 37) % 10) / 10,
}));

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function background(ctx: CanvasRenderingContext2D, t: number, sky: SkySkin) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.colors[0]);
  g.addColorStop(0.6, sky.colors[1]);
  g.addColorStop(1, sky.colors[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // A soft planet in the corner.
  const p = ctx.createRadialGradient(410, 600, 10, 410, 600, 150);
  p.addColorStop(0, `rgba(${sky.glow},0.35)`);
  p.addColorStop(1, `rgba(${sky.glow},0)`);
  ctx.fillStyle = p;
  ctx.fillRect(250, 440, 230, 280);
  for (const s of STARS) {
    const y = (s.y + t * 30 * s.z) % H;
    ctx.globalAlpha = 0.35 + s.z * 0.5;
    ctx.fillStyle = sky.star;
    ctx.fillRect(s.x, y, s.z * 2, s.z * 2);
  }
  ctx.globalAlpha = 1;
}

function ship(ctx: CanvasRenderingContext2D, game: ShooterGame, skin: ShipSkin) {
  const s = game.ship;
  if (s.invincible > 0 && Math.floor(s.invincible * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.tilt * 0.18);
  hull(ctx, 12 + Math.sin(game.time * 40) * 4, skin);
  ctx.restore();
  if (s.bubble) {
    ctx.strokeStyle = 'rgba(103,232,249,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 32 + Math.sin(game.time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** The ship itself, drawn around (0, 0). `f` is the length of the engine flame. */
function hull(ctx: CanvasRenderingContext2D, f: number, skin: ShipSkin) {
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.moveTo(-7, 14);
  ctx.lineTo(0, 14 + f);
  ctx.lineTo(7, 14);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-4, 14);
  ctx.lineTo(0, 14 + f * 0.6);
  ctx.lineTo(4, 14);
  ctx.fill();
  // Wings.
  ctx.fillStyle = skin.wing;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(24, 14);
  ctx.lineTo(20, 18);
  ctx.lineTo(0, 10);
  ctx.lineTo(-20, 18);
  ctx.lineTo(-24, 14);
  ctx.closePath();
  ctx.fill();
  // Body.
  const body = ctx.createLinearGradient(-10, 0, 10, 0);
  body.addColorStop(0, skin.body[0]);
  body.addColorStop(1, skin.body[1]);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(12, -6, 9, 16);
  ctx.lineTo(-9, 16);
  ctx.quadraticCurveTo(-12, -6, 0, -26);
  ctx.fill();
  // Emblem with a character.
  ctx.fillStyle = skin.emblem;
  ctx.beginPath();
  ctx.arc(0, 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `900 10px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(skin.mark, 0, 2.5);
  // Cockpit.
  ctx.fillStyle = skin.cockpit;
  ctx.beginPath();
  ctx.ellipse(0, -11, 3.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** One of the player's shots, its head at (x, y). */
function laser(ctx: CanvasRenderingContext2D, x: number, y: number, vx: number, vy: number, skin: LaserSkin) {
  ctx.strokeStyle = skin.color;
  ctx.fillStyle = skin.color;
  ctx.lineCap = 'round';
  ctx.lineWidth = skin.shape === 'beam' ? 4 : 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - vx * 0.022, y - vy * 0.022);
  ctx.stroke();
  if (skin.shape === 'orb') {
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin.shape === 'star') {
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 ? 3.5 : 8;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.fill();
  }
}

/** Shop preview: a small patch of sky with the ship firing. */
export function drawPreview(ctx: CanvasRenderingContext2D, w: number, h: number, skin: DefenseSkin) {
  // Show the planet corner of the sky, scaled down to the card.
  const s = Math.max(w / 300, h / 180);
  ctx.save();
  ctx.scale(s, s);
  ctx.translate(-(W - w / s), -(H - h / s - 20));
  background(ctx, 0, skySkin(skin.sky));
  ctx.restore();
  const shot = laserSkin(skin.laser);
  for (const [dx, y] of [[0, 14], [0, 40]]) laser(ctx, w / 2 + dx, y, 0, -620, shot);
  ctx.save();
  ctx.translate(w / 2, h - 36);
  ctx.scale(1.25, 1.25);
  hull(ctx, 13, shipSkin(skin.ship));
  ctx.restore();
}

/** A word plate. Always upright, so it can be read while the enemy moves. `sx` squashes it during a flip. */
function plate(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, color: string, ink: string, sx = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.max(0.05, sx), 1);
  rounded(ctx, -w / 2, -18, w, 36, 12);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(15,23,42,0.35)';
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = `800 25px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** The supply ship: gold, no word to read, always drops a power-up. */
function supply(ctx: CanvasRenderingContext2D, e: Enemy, game: ShooterGame) {
  const { x, y } = e;
  ctx.fillStyle = '#b45309';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 20, y - 4);
    ctx.lineTo(x + side * 46, y - 14 + Math.sin(game.time * 10) * 2);
    ctx.lineTo(x + side * 40, y + 6);
    ctx.fill();
  }
  rounded(ctx, x - 34, y - 16, 68, 32, 16);
  const g = ctx.createLinearGradient(0, y - 16, 0, y + 16);
  g.addColorStop(0, '#fde68a');
  g.addColorStop(1, '#f59e0b');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.font = `900 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('补给', x, y + 1);
  ctx.fillStyle = `rgba(253,224,71,${0.4 + Math.sin(game.time * 8) * 0.3})`;
  ctx.beginPath();
  ctx.arc(x, y + 22, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** 字星怪: a little saucer alien holding a word plate. Teal ones are shapeshifters. */
function enemy(ctx: CanvasRenderingContext2D, e: Enemy, game: ShooterGame) {
  if (e.kind === 'supply') return supply(ctx, e, game);
  const shifter = e.texts.length > 1;
  const scan = game.powers.scan > 0 && game.isCorrect(e);
  const red = e.angry || (e.flash > 0 && e.armor === 0);
  const bob = Math.sin(game.time * 3 + e.id) * 2;
  const x = e.x;
  const y = e.y + bob;
  if (scan) {
    ctx.fillStyle = 'rgba(74,222,128,0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, e.w / 2 + 14, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dome with one big eye, above the plate.
  ctx.fillStyle = red ? '#fca5a5' : shifter ? '#99f6e4' : '#c4b5fd';
  ctx.beginPath();
  ctx.ellipse(x, y - 20, 17, 14, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y - 25, 6, 0, Math.PI * 2);
  ctx.fill();
  const look = Math.max(-2, Math.min(2, (game.ship.x - x) / 80));
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(x + look, y - 24, 3, 0, Math.PI * 2);
  ctx.fill();
  if (e.angry) {
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 35);
    ctx.lineTo(x + 2, y - 30);
    ctx.moveTo(x + 8, y - 35);
    ctx.lineTo(x - 2, y - 30);
    ctx.stroke();
  }
  // Saucer rim with blinking lights.
  ctx.fillStyle = red ? '#dc2626' : shifter ? '#0d9488' : '#7c3aed';
  ctx.beginPath();
  ctx.ellipse(x, y - 15, e.w / 2 + 6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let k = -1; k <= 1; k++) {
    ctx.fillStyle = Math.floor(game.time * 4 + k + e.id) % 3 === 0 ? '#fde047' : shifter ? '#5eead4' : '#a78bfa';
    ctx.beginPath();
    ctx.arc(x + k * (e.w / 3), y - 15, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // A flipping sign squashes to nothing and opens again showing the other word.
  const sx = e.flip > 0 ? Math.abs(Math.cos((1 - e.flip / FLIP_TIME) * Math.PI)) : 1;
  plate(ctx, e.texts[e.show], x, y + 6, e.w, red ? '#fee2e2' : shifter ? '#ccfbf1' : '#ffffff', red ? '#991b1b' : '#0f172a', sx);
  if (shifter) {
    // Little turning arrows on both sides say "this one changes".
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 2.5;
    for (const side of [-1, 1]) {
      const cx = x + side * (e.w / 2 + 9);
      const a0 = game.time * 3 * side;
      ctx.beginPath();
      ctx.arc(cx, y + 6, 6, a0, a0 + Math.PI * 1.4);
      ctx.stroke();
    }
  }
  if (e.armor > 0) {
    // Steel brackets on the plate: the first hit only breaks them.
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    rounded(ctx, x - e.w / 2 - 3, y - 15, e.w + 6, 42, 13);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.arc(x + dx * (e.w / 2 - 2), y + 6 + dy * 18, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function orderBoss(ctx: CanvasRenderingContext2D, b: Boss, game: ShooterGame) {
  const { x, y } = b;
  const open = b.phase === 'open';
  ctx.save();
  if (b.phase === 'dying') ctx.translate(Math.sin(b.t * 50) * 4, Math.cos(b.t * 43) * 3);
  // Shield ring (only while pieces are up).
  if (b.phase === 'shield') {
    ctx.strokeStyle = 'rgba(167,139,250,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 178, 108, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Hull.
  const hull = ctx.createLinearGradient(0, y - 40, 0, y + 40);
  hull.addColorStop(0, '#6d28d9');
  hull.addColorStop(1, '#312e81');
  ctx.fillStyle = b.flash > 0 ? '#fde68a' : hull;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 130, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4c1d95';
  ctx.beginPath();
  ctx.ellipse(x, y - 14, 70, 36, 0, Math.PI, 0);
  ctx.fill();
  // Horns.
  ctx.fillStyle = '#f59e0b';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 50, y - 36);
    ctx.lineTo(x + side * 76, y - 74);
    ctx.lineTo(x + side * 64, y - 30);
    ctx.fill();
  }
  // Lights along the rim.
  for (let k = -5; k <= 5; k++) {
    ctx.fillStyle = Math.floor(game.time * 5 + k) % 4 === 0 ? '#fde047' : '#a78bfa';
    ctx.beginPath();
    ctx.arc(x + k * 22, y + 18 - Math.abs(k) * 0.8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Core: covered while the shield is up, glowing and hittable while open.
  ctx.beginPath();
  ctx.arc(x, y, CORE_R, 0, Math.PI * 2);
  if (open) {
    const g = ctx.createRadialGradient(x, y, 4, x, y, CORE_R);
    g.addColorStop(0, '#fff7ed');
    g.addColorStop(0.5, '#f97316');
    g.addColorStop(1, '#b91c1c');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = `rgba(253,224,71,${0.5 + Math.sin(game.time * 12) * 0.4})`;
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1e1b4b';
    ctx.fill();
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Angry eye slit.
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 5 + Math.abs(Math.sin(game.time * 2)) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  healthBar(ctx, b);

  // Shield pieces: hexagon crystals with characters.
  for (const p of b.pieces) {
    if (p.broken) continue;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      ctx.lineTo(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26);
    }
    ctx.closePath();
    ctx.fillStyle = p.flash > 0 ? '#fecaca' : '#ede9fe';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.flash > 0 ? '#dc2626' : '#8b5cf6';
    ctx.stroke();
    ctx.fillStyle = '#1e1b4b';
    ctx.font = `800 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.char, p.x, p.y + 1);
  }

  if (open) {
    ctx.fillStyle = '#fde047';
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`护盾破了！快打核心 ${Math.ceil(b.openLeft)}`, W / 2, y + 70);
  }
}

/** Face colours of the 变脸大王: it changes face every time it is hit. */
const FACES = [
  { base: '#dc2626', mark: '#111827', brow: '#111827' },
  { base: '#f8fafc', mark: '#1d4ed8', brow: '#111827' },
  { base: '#111827', mark: '#f8fafc', brow: '#facc15' },
  { base: '#facc15', mark: '#b91c1c', brow: '#111827' },
  { base: '#16a34a', mark: '#fde047', brow: '#111827' },
  { base: '#2563eb', mark: '#f8fafc', brow: '#111827' },
];

/** 变脸大王: a giant opera face. Four masks carry the options and swap places. */
function maskBoss(ctx: CanvasRenderingContext2D, b: Boss, game: ShooterGame) {
  const { x, y } = b;
  const f = FACES[b.face % FACES.length];
  ctx.save();
  if (b.phase === 'dying') ctx.translate(Math.sin(b.t * 50) * 4, Math.cos(b.t * 43) * 3);
  // Headdress with pompoms.
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.ellipse(x, y - 52, 92, 34, 0, Math.PI, 0);
  ctx.fill();
  for (let k = -3; k <= 3; k++) {
    ctx.fillStyle = k % 2 ? '#f43f5e' : '#facc15';
    ctx.beginPath();
    ctx.arc(x + k * 26, y - 78 + Math.abs(k) * 6 + Math.sin(game.time * 4 + k) * 2, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Face.
  ctx.fillStyle = b.flash > 0 ? '#fde68a' : f.base;
  ctx.beginPath();
  ctx.ellipse(x, y, 74, 82, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#facc15';
  ctx.stroke();
  // Forehead mark and cheek swirls.
  ctx.fillStyle = f.mark;
  ctx.beginPath();
  ctx.moveTo(x, y - 70);
  ctx.quadraticCurveTo(x + 14, y - 44, x, y - 24);
  ctx.quadraticCurveTo(x - 14, y - 44, x, y - 70);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * 44, y + 26, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fierce brows and eyes that follow the ship.
  ctx.strokeStyle = f.brow;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 14, y - 20);
    ctx.quadraticCurveTo(x + side * 36, y - 38, x + side * 58, y - 22);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(x + side * 34, y - 6, 15, 9, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    const look = Math.max(-5, Math.min(5, (game.ship.x - x) / 40));
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(x + side * 34 + look, y - 5, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Mouth.
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.ellipse(x, y + 46, 22, b.phase === 'between' ? 14 : 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  healthBar(ctx, b);

  // The masks with the options.
  for (const m of b.masks) {
    if (m.broken) continue;
    const red = m.flash > 0;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(Math.sin(game.time * 2 + m.slot) * 0.05);
    rounded(ctx, -m.w / 2, -26, m.w, 52, 24);
    ctx.fillStyle = red ? '#fecaca' : '#fff7ed';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = red ? '#dc2626' : ['#dc2626', '#1d4ed8', '#16a34a', '#a16207'][m.slot % 4];
    ctx.stroke();
    ctx.fillStyle = red ? '#991b1b' : '#111827';
    ctx.font = `800 25px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.text, 0, 1);
    ctx.restore();
    if (game.powers.scan > 0 && m.correct) {
      ctx.strokeStyle = 'rgba(74,222,128,0.8)';
      ctx.lineWidth = 3;
      rounded(ctx, m.x - m.w / 2 - 6, m.y - 32, m.w + 12, 64, 28);
      ctx.stroke();
    }
  }
}

function healthBar(ctx: CanvasRenderingContext2D, b: Boss) {
  if (b.phase === 'enter') return;
  const w = 200;
  rounded(ctx, W / 2 - w / 2, 14, w, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fill();
  rounded(ctx, W / 2 - w / 2, 14, (w * Math.max(0, b.hp)) / b.maxHp, 10, 5);
  ctx.fillStyle = '#f43f5e';
  ctx.fill();
}

export function drawScene(ctx: CanvasRenderingContext2D, game: ShooterGame, skin: DefenseSkin = {}) {
  background(ctx, game.time, skySkin(skin.sky));
  if (game.powers.slow > 0) {
    ctx.fillStyle = 'rgba(56,189,248,0.08)';
    ctx.fillRect(0, 0, W, H);
  }
  if (game.boss) (game.boss.kind === 'order' ? orderBoss : maskBoss)(ctx, game.boss, game);
  for (const e of game.enemies) if (e.state !== 'dead') enemy(ctx, e, game);

  // Power-up capsules.
  for (const d of game.drops) {
    rounded(ctx, d.x - 16, d.y - 16, 32, 32, 10);
    ctx.fillStyle = '#0e7490';
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(POWER_CHAR[d.kind], d.x, d.y + 1);
  }

  // Player lasers.
  const shot = laserSkin(skin.laser);
  for (const s of game.shots) laser(ctx, s.x, s.y, s.vx, s.vy, shot);
  // Enemy bullets: glowing pink orbs.
  for (const b of game.enemyShots) {
    ctx.fillStyle = 'rgba(244,114,182,0.35)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdf2f8';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (game.phase !== 'over' || game.won) ship(ctx, game, shipSkin(skin.ship));

  for (const p of game.sparks) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of game.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 2);
    ctx.fillStyle = f.color;
    ctx.font = `900 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (game.paused) {
    ctx.fillStyle = 'rgba(2,6,23,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.font = `900 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('暂停', W / 2, H / 2 - 10);
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText('按 P 或点「继续」', W / 2, H / 2 + 30);
  }
}
