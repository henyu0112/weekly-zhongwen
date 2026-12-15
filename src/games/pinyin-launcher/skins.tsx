'use client';

import { useEffect, useRef } from 'react';
import { GROUND, SLING } from './game';
import { background, drawBird, skyTheme, slingFrame, slingTheme } from './draw';

/** Shop preview: the slingshot corner of the board, in the chosen sky or slingshot. */
export function LaunchPreview({ itemId }: { itemId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 240;
    const h = canvas.clientHeight || 112;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Show the left part of the world, from the treetops down to the ground.
    const s = Math.min(w / 430, h / 230);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, 0, dpr * (h - (GROUND + 30) * s));
    const isSky = itemId.startsWith('sky.');
    background(ctx, skyTheme(isSky ? itemId : undefined));
    slingFrame(ctx, slingTheme(isSky ? undefined : itemId));
    drawBird(ctx, 'normal', SLING.x, SLING.y - 4, -0.2);
    drawBird(ctx, 'heavy', 330, GROUND - 23, 0, 0.9);
    drawBird(ctx, 'dash', 260, GROUND - 17, 0, 0.9);
  }, [itemId]);
  return <canvas ref={ref} aria-hidden className="block h-full w-full" />;
}
