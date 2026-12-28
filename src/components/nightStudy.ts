/**
 * EXPERIMENT: the night sky's "learning" layer, drawn on the Scenery canvas.
 * Sky lanterns carry characters about studying, and the stars form simple
 * picture characters. Both light up when the cursor comes near.
 */

const KAI = '"KaiTi", "STKaiti", "Kaiti SC", "楷体", "Noto Serif SC", serif';

const LANTERN_CHARS = ['学', '读', '写', '书', '问', '思', '智', '勤'];

/** Strokes on a 100 × 100 square; every corner is a star. */
const CONSTELLATIONS: { char: string; at: [number, number]; lines: number[][] }[] = [
  {
    char: '山',
    at: [0.13, 0.27],
    lines: [[50, 8, 50, 82], [16, 40, 16, 82, 50, 82, 84, 82, 84, 40]],
  },
  {
    char: '大',
    at: [0.84, 0.46],
    lines: [[14, 36, 50, 36, 86, 36], [50, 8, 50, 36, 38, 66, 14, 92], [50, 36, 64, 66, 88, 92]],
  },
  {
    char: '木',
    at: [0.1, 0.55],
    lines: [[12, 34, 50, 34, 88, 34], [50, 8, 50, 34, 50, 94], [50, 34, 30, 60, 12, 76], [50, 34, 70, 60, 88, 76]],
  },
];

interface Lantern {
  x: number;
  y: number;
  push: number;
  speed: number;
  size: number;
  word: number;
  seed: number;
  near: number;
}

export function createNightStudy() {
  let lanterns: Lantern[] = [];
  let next = 0;
  const near = CONSTELLATIONS.map(() => 0);

  /** Lanterns keep to the sides on wide screens, so they don't sit behind the text. */
  const sideX = (w: number, i: number) => {
    if (w < 900) return Math.random() * w;
    const inSide = Math.random() * w * 0.2;
    return i % 2 ? w - 30 - inSide : 30 + inSide;
  };

  const resize = (w: number, h: number) => {
    const count = w < 640 ? 3 : 7;
    lanterns = Array.from({ length: count }, (_, i) => ({
      x: sideX(w, i),
      y: ((i + 0.5) / count) * h * 1.2,
      push: 0,
      speed: 0.18 + Math.random() * 0.22,
      size: (w < 640 ? 15 : 21) + Math.random() * 7,
      word: next++ % LANTERN_CHARS.length,
      seed: Math.random() * 100,
      near: 0,
    }));
  };

  const constellations = (ctx: CanvasRenderingContext2D, w: number, h: number, time: number, px: number, py: number) => {
    const size = Math.min(150, Math.max(80, w * 0.11));
    CONSTELLATIONS.forEach((c, i) => {
      // Phones only have room for one.
      if (w < 640 && i !== 0) return;
      const cx = c.at[0] * w;
      // Higher on phones, clear of the headline.
      const cy = (w < 640 ? 0.19 : c.at[1]) * h;
      const hot = Math.hypot(px - cx, py - cy) < size * 0.8 ? 1 : 0;
      near[i] += (hot - near[i]) * 0.08;
      const glow = near[i];
      const to = (x: number, y: number): [number, number] => [cx + (x / 100 - 0.5) * size, cy + (y / 100 - 0.5) * size];

      // A faint brush character behind the stars appears as you come close.
      if (glow > 0.02) {
        ctx.font = `900 ${size * 1.05}px ${KAI}`;
        ctx.fillStyle = `rgba(255,214,130,${glow * 0.22})`;
        ctx.fillText(c.char, cx, cy);
      }
      ctx.strokeStyle = `rgba(190,210,255,${0.24 + glow * 0.56})`;
      ctx.lineWidth = 1 + glow;
      for (const line of c.lines) {
        ctx.beginPath();
        for (let k = 0; k < line.length; k += 2) ctx.lineTo(...to(line[k], line[k + 1]));
        ctx.stroke();
      }
      let star = 0;
      for (const line of c.lines) {
        for (let k = 0; k < line.length; k += 2) {
          const [x, y] = to(line[k], line[k + 1]);
          const twinkle = 0.7 + Math.sin(time * 2 + i * 3 + star++) * 0.3;
          ctx.fillStyle = `rgba(255,240,200,${twinkle * 0.18})`;
          ctx.beginPath();
          ctx.arc(x, y, 6 + glow * 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,248,225,${twinkle})`;
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  };

  const draw = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    pointer: { x: number; y: number },
    wind: number,
  ) => {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    constellations(ctx, w, h, time, pointer.x, pointer.y);

    lanterns.forEach((l, i) => {
      const x = l.x + Math.sin(time * 0.5 + l.seed) * 14 + l.push;
      const dist = Math.hypot(pointer.x - x, pointer.y - l.y);
      l.near += ((dist < 90 ? 1 : 0) - l.near) * 0.1;
      // Drift upwards, slowing while the cursor is on one.
      l.y -= l.speed * (1 - l.near * 0.85) + wind * 0.6;
      l.push *= 0.96;
      if (dist < 90 && dist > 1) l.push += ((x - pointer.x) / dist) * 0.25;
      if (l.y < -l.size * 3) {
        l.y = h + l.size * 3;
        l.x = sideX(w, i);
        l.word = next++ % LANTERN_CHARS.length;
      }
      if (l.y > h + l.size * 3) l.y = -l.size * 3;

      const char = LANTERN_CHARS[l.word];
      const s = l.size * (1 + l.near * 0.18);
      const flicker = 0.85 + Math.sin(time * 7 + l.seed) * 0.08;
      const halo = ctx.createRadialGradient(x, l.y, s * 0.3, x, l.y, s * 3);
      halo.addColorStop(0, `rgba(255,170,70,${(0.28 + l.near * 0.2) * flicker})`);
      halo.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(x - s * 3, l.y - s * 3, s * 6, s * 6);

      // Paper body: wide at the top, narrower at the mouth.
      const body = ctx.createLinearGradient(x, l.y - s * 1.2, x, l.y + s * 1.2);
      body.addColorStop(0, '#e8743a');
      body.addColorStop(0.7, '#ffb95c');
      body.addColorStop(1, '#ffe3a1');
      ctx.globalAlpha = 0.72 + l.near * 0.28;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.55, l.y + s * 1.15);
      ctx.bezierCurveTo(x - s * 1.15, l.y + s * 0.2, x - s, l.y - s * 1.25, x, l.y - s * 1.25);
      ctx.bezierCurveTo(x + s, l.y - s * 1.25, x + s * 1.15, l.y + s * 0.2, x + s * 0.55, l.y + s * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(x - s * 0.55, l.y + s * 1.12, s * 1.1, s * 0.16);
      ctx.font = `900 ${s * 1.05}px ${KAI}`;
      ctx.fillText(char, x, l.y - s * 0.08);
      ctx.globalAlpha = 1;
    });
  };

  return { resize, draw };
}
