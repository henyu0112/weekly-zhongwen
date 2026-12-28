'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { createNightStudy } from './nightStudy';

/**
 * EXPERIMENT: a living ink-painting background behind the whole site.
 * Mountains shift with scroll and cursor, petals are blown about by the
 * pointer, and the mouse leaves a faint brush trail. At night the sky has
 * character lanterns and constellations instead (nightStudy.ts).
 * It never takes clicks, rests on game pages so games keep their frame rate,
 * and stays still when the device asks to reduce motion.
 */

/** Ridge outlines on a 1440 × 320 view, far to near. */
const RIDGES = [
  'M0 190 C90 150 140 60 215 75 S330 190 420 170 S560 40 650 70 S760 200 880 175 S1010 85 1100 105 S1230 190 1320 150 S1410 120 1440 130 V320 H0Z',
  'M0 240 C120 225 170 130 270 145 S420 265 540 235 S690 135 800 165 S930 260 1060 225 S1210 120 1300 150 S1400 220 1440 215 V320 H0Z',
  'M0 285 C100 250 200 240 300 270 S480 310 600 275 S780 225 900 260 S1090 305 1200 270 S1360 240 1440 260 V320 H0Z',
];

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  turn: number;
  seed: number;
}

export function Scenery() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const path = usePathname();
  const playing = /^\/games\/[^/]+/.test(path);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!root || !canvas || !ctx) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (playing || calm) return;

    let w = 0;
    let h = 0;
    let motes: Mote[] = [];
    const study = createNightStudy();
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 640 ? 18 : 42;
      motes = Array.from({ length: count }, (_, i) => motes[i] ?? spawn(Math.random() * w, Math.random() * h));
      study.resize(w, h);
    };
    const spawn = (x: number, y: number): Mote => ({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 3 + Math.random() * 5,
      spin: Math.random() * Math.PI * 2,
      turn: (Math.random() - 0.5) * 0.04,
      seed: Math.random() * 100,
    });

    const pointer = { x: -999, y: -999, vx: 0, vy: 0, mx: 0, my: 0 };
    let ease = { x: 0, y: 0 };
    let trail: { x: number; y: number; life: number; width: number }[] = [];
    let lastScroll = window.scrollY;
    let wind = 0;

    const move = (e: PointerEvent) => {
      if (pointer.x > -999) {
        pointer.vx = e.clientX - pointer.x;
        pointer.vy = e.clientY - pointer.y;
      }
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.mx = e.clientX / w - 0.5;
      pointer.my = e.clientY / h - 0.5;
      if (e.pointerType === 'mouse') {
        const speed = Math.hypot(pointer.vx, pointer.vy);
        // A slow hand presses a thick stroke, a fast one a thin stroke, like a brush.
        trail.push({ x: e.clientX, y: e.clientY, life: 1, width: Math.max(2, 14 - speed * 0.25) });
        if (trail.length > 60) trail.shift();
      }
      // Light the card under the cursor (see .glow in globals.css).
      const card = (e.target as Element | null)?.closest?.('.glow') as HTMLElement | null;
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--px', `${e.clientX - r.left}px`);
        card.style.setProperty('--py', `${e.clientY - r.top}px`);
      }
    };
    const leave = () => {
      pointer.x = -999;
      trail = [];
    };
    /** A tap on empty space shakes a few blossoms loose. */
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('a, button, input, select, textarea, label, canvas')) return;
      for (let i = 0; i < 10; i++) {
        const m = spawn(e.clientX, e.clientY);
        const a = Math.random() * Math.PI * 2;
        m.vx = Math.cos(a) * (2 + Math.random() * 3);
        m.vy = Math.sin(a) * (2 + Math.random() * 3);
        motes.push(m);
      }
      if (motes.length > 90) motes.splice(0, motes.length - 90);
    };

    let raf = 0;
    let time = 0;
    const frame = () => {
      time += 1 / 60;
      const scroll = window.scrollY;
      wind = wind * 0.9 + (scroll - lastScroll) * 0.02;
      lastScroll = scroll;
      ease = { x: ease.x + (pointer.mx - ease.x) * 0.05, y: ease.y + (pointer.my - ease.y) * 0.05 };
      const max = Math.max(1, document.documentElement.scrollHeight - h);
      root.style.setProperty('--mx', ease.x.toFixed(4));
      root.style.setProperty('--my', ease.y.toFixed(4));
      root.style.setProperty('--scroll', (scroll / max).toFixed(4));

      const night = document.documentElement.dataset.theme === 'dark';
      ctx.clearRect(0, 0, w, h);

      // Brush trail behind the mouse.
      ctx.lineCap = 'round';
      for (let i = 1; i < trail.length; i++) {
        const p = trail[i];
        ctx.strokeStyle = night ? `rgba(125,180,255,${p.life * 0.28})` : `rgba(30,58,112,${p.life * 0.2})`;
        ctx.lineWidth = p.width * p.life;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      for (const p of trail) p.life -= 0.025;
      trail = trail.filter((p) => p.life > 0);

      if (night) study.draw(ctx, w, h, time, pointer, wind);

      // Fewer fireflies than petals, so the lanterns and stars stand out.
      const shown = night ? Math.ceil(motes.length / 3) : motes.length;
      for (const m of motes.slice(0, shown)) {
        const dx = m.x - pointer.x;
        const dy = m.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140 && dist > 0.1) {
          const f = 1 - dist / 140;
          m.vx += (dx / dist) * f * 0.6 + pointer.vx * f * 0.02;
          m.vy += (dy / dist) * f * 0.6 + pointer.vy * f * 0.02;
        }
        // Petals fall; fireflies float.
        m.vx += Math.sin(time * 0.8 + m.seed) * 0.012 + (night ? 0 : 0.006);
        m.vy += night ? Math.cos(time * 0.6 + m.seed) * 0.012 : 0.018;
        m.vy -= wind * 0.08;
        m.vx *= 0.97;
        m.vy *= 0.97;
        m.x += m.vx;
        m.y += m.vy;
        m.spin += m.turn + m.vx * 0.01;
        if (m.x > w + 20) m.x = -20;
        if (m.x < -20) m.x = w + 20;
        if (m.y > h + 20) m.y = -20;
        if (m.y < -20) m.y = h + 20;

        if (night) {
          const glow = 0.45 + Math.sin(time * 2 + m.seed) * 0.3;
          ctx.fillStyle = `rgba(253,224,130,${glow * 0.18})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 1.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(254,240,170,${glow + 0.2})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.spin);
          // Squash as it turns, so it looks like it is tumbling.
          ctx.scale(1, 0.55 + Math.abs(Math.sin(time * 1.5 + m.seed)) * 0.45);
          ctx.fillStyle = m.seed > 60 ? 'rgba(244,114,128,0.6)' : 'rgba(251,160,175,0.55)';
          ctx.beginPath();
          ctx.moveTo(0, -m.size);
          ctx.bezierCurveTo(m.size, -m.size, m.size, m.size * 0.6, 0, m.size);
          ctx.bezierCurveTo(-m.size, m.size * 0.6, -m.size, -m.size, 0, -m.size * 0.5);
          ctx.fill();
          ctx.restore();
        }
      }
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
      raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);
    const sync = () => {
      cancelAnimationFrame(raf);
      lastScroll = window.scrollY;
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    document.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [playing]);

  return (
    <div ref={rootRef} aria-hidden className={`scenery ${playing ? 'scenery-quiet' : ''}`}>
      <div className="scenery-orb" />
      <div className="scenery-mist scenery-mist-a" />
      <div className="scenery-mist scenery-mist-b" />
      {RIDGES.map((d, i) => (
        <svg key={i} className={`scenery-ridge scenery-ridge-${i}`} viewBox="0 0 1440 320" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`ridge-${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ink)" stopOpacity="1" />
              <stop offset="1" stopColor="var(--ink)" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          <path d={d} fill={`url(#ridge-${i})`} />
        </svg>
      ))}
      <canvas ref={canvasRef} className="scenery-canvas" />
    </div>
  );
}
