'use client';

import { useEffect, useRef } from 'react';
import { drawPreview } from './draw';

/**
 * Cosmetic skins for 汉字保卫战 (sold in the shop, see src/data/shop.ts).
 * Skies stay dark so word plates remain readable, and no laser is pink, so
 * your shots are never mistaken for enemy bullets.
 */
export interface ShipSkin {
  wing: string;
  body: [string, string];
  emblem: string;
  mark: string;
  cockpit: string;
}
export interface LaserSkin {
  color: string;
  shape: 'beam' | 'star' | 'orb';
}
export interface SkySkin {
  colors: [string, string, string];
  glow: string;
  star: string;
}

const SHIPS: Record<string, ShipSkin> = {
  'ship.classic': { wing: '#0e7490', body: ['#a5f3fc', '#22d3ee'], emblem: '#dc2626', mark: '中', cockpit: '#1e3a8a' },
  'ship.dragon': { wing: '#991b1b', body: ['#fca5a5', '#dc2626'], emblem: '#facc15', mark: '龙', cockpit: '#450a0a' },
  'ship.jade': { wing: '#047857', body: ['#d1fae5', '#34d399'], emblem: '#065f46', mark: '玉', cockpit: '#064e3b' },
  'ship.panda': { wing: '#111827', body: ['#ffffff', '#d1d5db'], emblem: '#111827', mark: '熊', cockpit: '#111827' },
  'ship.gold': { wing: '#b45309', body: ['#fef9c3', '#f59e0b'], emblem: '#b91c1c', mark: '金', cockpit: '#78350f' },
};
const LASERS: Record<string, LaserSkin> = {
  'laser.blue': { color: '#67e8f9', shape: 'beam' },
  'laser.fire': { color: '#fb923c', shape: 'beam' },
  'laser.jade': { color: '#4ade80', shape: 'orb' },
  'laser.star': { color: '#fde047', shape: 'star' },
};
const SKIES: Record<string, SkySkin> = {
  'space.deep': { colors: ['#0b1030', '#1a1446', '#2a1650'], glow: '244,114,182', star: '#e0e7ff' },
  'space.aurora': { colors: ['#031b22', '#06343a', '#0f3d3e'], glow: '74,222,128', star: '#ccfbf1' },
  'space.sunset': { colors: ['#1c0f2e', '#45183f', '#6b2a32'], glow: '251,146,60', star: '#ffedd5' },
  'space.lantern': { colors: ['#14060a', '#350d16', '#571420'], glow: '250,204,21', star: '#fde68a' },
};

export const shipSkin = (id?: string) => SHIPS[id ?? ''] ?? SHIPS['ship.classic'];
export const laserSkin = (id?: string) => LASERS[id ?? ''] ?? LASERS['laser.blue'];
export const skySkin = (id?: string) => SKIES[id ?? ''] ?? SKIES['space.deep'];

export interface DefenseSkin {
  ship?: string;
  laser?: string;
  sky?: string;
}

/** Shop preview: the ship firing, with the chosen item applied. */
export function DefensePreview({ itemId }: { itemId: string }) {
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
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPreview(ctx, w, h, {
      ship: itemId.startsWith('ship.') ? itemId : undefined,
      laser: itemId.startsWith('laser.') ? itemId : undefined,
      sky: itemId.startsWith('space.') ? itemId : undefined,
    });
  }, [itemId]);
  return <canvas ref={ref} aria-hidden className="block h-full w-full" />;
}
