'use client';

import { useId } from 'react';

/**
 * EXPERIMENT: ink-painting scenes for the game cards, matching the site's
 * scenery. A game without a scene here keeps its icon on a coloured panel.
 * The canvas is 360 × 180 and cropped to fit, so the subject stays near the middle.
 */

/** Points along a chain of cubic curves, used to build a brush stroke. */
function stroke(curves: number[][], steps = 34) {
  return curves.flatMap(([x0, y0, x1, y1, x2, y2, x3, y3]) =>
    Array.from({ length: steps }, (_, i) => {
      const t = i / steps;
      const u = 1 - t;
      return [
        u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
        u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
      ];
    }),
  );
}

// The snake's body, tail to neck: thin at the tail, full in the middle.
const BODY = stroke([
  [62, 128, 82, 156, 120, 150, 138, 122],
  [138, 122, 156, 94, 178, 70, 204, 88],
  [204, 88, 230, 106, 232, 108, 250, 82],
]);
const radius = (i: number) => 2 + 11 * Math.min(1, i / (BODY.length * 0.55));

function Bamboo({ x, lean }: { x: number; lean: number }) {
  return (
    <g transform={`translate(${x} 180) rotate(${lean})`} fill="var(--scene-ink)" opacity="0.45">
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-3.5 + i * 0.3} y={-44 * (i + 1)} width={7 - i * 0.6} height="41" rx="3" />
      ))}
      {[-96, -138].map((y, i) => (
        <g key={y} transform={`translate(0 ${y}) scale(${i ? -1 : 1} 1)`}>
          <path d="M2 0 Q22 -14 40 -6 Q22 -3 2 0Z" />
          <path d="M2 2 Q18 8 27 24 Q10 17 2 2Z" />
          <path d="M2 -1 Q12 -22 28 -28 Q20 -12 2 -1Z" />
        </g>
      ))}
    </g>
  );
}

function SnakeScene({ id }: { id: string }) {
  const rough = `url(#${id}-rough)`;
  return (
    <>
      <circle cx="214" cy="42" r="18" fill="var(--scene-sun)" opacity="0.85" />
      <Hills />
      <Bamboo x={44} lean={4} />
      <Bamboo x={326} lean={-5} />

      <g filter={rough}>
        {BODY.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={radius(i)} fill="var(--scene-snake)" />
        ))}
        {/* Head */}
        <ellipse cx="257" cy="72" rx="19" ry="14" fill="var(--scene-snake)" transform="rotate(-38 257 72)" />
      </g>
      {/* Belly highlight and ink scales */}
      {BODY.filter((_, i) => i > 24 && i % 7 === 0).map(([x, y], i) => (
        <path key={i} d={`M${x - 5} ${y - 2} q5 7 10 0`} fill="none" stroke="var(--scene-scale)" strokeWidth="1.6" strokeLinecap="round" />
      ))}
      <circle cx="260" cy="67" r="4.2" fill="#fffdf5" />
      <circle cx="261" cy="66.5" r="2" fill="#14213d" />
      <path d="M270 62 q10 -5 13 -12 M283 50 l-1 -7 M283 50 l7 -2" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" />

      {/* Characters to eat, stamped like seals. */}
      <Seal c="汉" x={104} y={66} a={-8} />
      <Seal c="字" x={156} y={42} a={7} />
      <Rough id={id} />
    </>
  );
}

/** A red seal stamp with one character. */
function Seal({ c, x, y, a = 0, size = 30 }: { c: string; x: number; y: number; a?: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${size / 30})`}>
      <rect x="-15" y="-15" width="30" height="30" rx="4" fill="#b91c1c" />
      <rect x="-12" y="-12" width="24" height="24" rx="2" fill="none" stroke="#fdf2e3" strokeWidth="1" opacity="0.8" />
      <Char c={c} y={1} size={18} fill="#fdf2e3" />
    </g>
  );
}

function Char({ c, x = 0, y = 0, size, fill }: { c: string; x?: number; y?: number; size: number; fill: string }) {
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="900" fill={fill} fontFamily="KaiTi, STKaiti, 'Kaiti SC', serif">
      {c}
    </text>
  );
}

/** Two washes of distant mountains, shared by the land scenes. */
function Hills() {
  return (
    <>
      <path d="M0 140 C40 112 62 82 96 96 S150 140 190 120 S250 70 290 100 S340 128 360 112 V180 H0Z" fill="var(--scene-ink)" opacity="0.1" />
      <path d="M0 162 C50 132 100 146 140 158 S230 132 270 144 S330 162 360 150 V180 H0Z" fill="var(--scene-ink)" opacity="0.18" />
    </>
  );
}

/** Gives shapes the slightly ragged edge of a wet brush. */
function Rough({ id }: { id: string }) {
  return (
    <filter id={`${id}-rough`} x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" />
      <feDisplacementMap in="SourceGraphic" scale="4" />
    </filter>
  );
}

function SlashScene({ id }: { id: string }) {
  const half = (
    <>
      <path d="M0 -44 A44 44 0 0 0 0 44 Z" fill="#2f6b45" />
      <path d="M0 -38 A38 38 0 0 0 0 38 Z" fill="#e8f0cf" />
      <path d="M0 -33 A33 33 0 0 0 0 33 Z" fill="#d94f4a" />
      {[
        [-14, -16, -20],
        [-22, 2, 0],
        [-13, 18, 20],
        [-7, 1, 0],
      ].map(([x, y, a]) => (
        <ellipse key={`${x}${y}`} cx={x} cy={y} rx="2.4" ry="3.8" fill="#2a1410" transform={`rotate(${a} ${x} ${y})`} />
      ))}
    </>
  );
  return (
    <>
      <circle cx="300" cy="100" r="16" fill="var(--scene-sun)" opacity="0.85" />
      <Hills />
      <g filter={`url(#${id}-rough)`}>
        <g transform="translate(160 94) rotate(-20)">{half}</g>
        <g transform="translate(200 86) rotate(20) scale(-1 1)">{half}</g>
        {/* One sweeping brush stroke: thick in the middle, thin at the ends. */}
        <path d="M84 158 C140 118 210 62 300 22 C232 78 168 124 84 158Z" fill="var(--scene-stroke)" />
        {[
          [126, 66, 5],
          [112, 80, 3],
          [250, 112, 6],
          [262, 126, 3],
          [236, 130, 2.5],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#d94f4a" />
        ))}
      </g>
      <Seal c="斩" x={88} y={76} a={-8} />
      <Rough id={id} />
    </>
  );
}

function PopScene({ id }: { id: string }) {
  const bubbles: [string, number, number, number][] = [
    ['汉', 148, 76, 34],
    ['字', 222, 58, 27],
    ['词', 262, 108, 20],
    ['', 98, 58, 12],
    ['', 196, 112, 8],
    ['', 120, 118, 6],
  ];
  return (
    <>
      <circle cx="292" cy="46" r="16" fill="var(--scene-sun)" opacity="0.8" />
      <Hills />
      {/* Lotus pond */}
      <path d="M0 140 Q90 130 180 140 T360 138 V180 H0Z" fill="var(--scene-water)" opacity="0.5" />
      <g filter={`url(#${id}-rough)`}>
        {[
          [72, 148, 34],
          [130, 164, 26],
          [296, 150, 32],
        ].map(([x, y, r]) => (
          <path key={x} d={`M${x} ${y} l${r * 0.9} ${-r * 0.2} a${r} ${r * 0.36} 0 1 0 ${r * 0.05} ${r * 0.3}Z`} fill="var(--scene-snake)" opacity="0.9" />
        ))}
        {/* Lotus flower */}
        <g transform="translate(96 140)">
          {[-58, -30, 30, 58, 0].map((a) => (
            <path key={a} d="M0 0 C-13 -12 -9 -30 0 -36 C9 -30 13 -12 0 0Z" fill={a ? '#ee9aa6' : '#e4707f'} transform={`rotate(${a})`} />
          ))}
        </g>
      </g>
      {bubbles.map(([c, x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r} fill="var(--scene-bubble)" stroke="var(--scene-ink)" strokeWidth="1.8" />
          <path d={`M${x - r * 0.65} ${y - r * 0.2} A${r * 0.68} ${r * 0.68} 0 0 1 ${x - r * 0.2} ${y - r * 0.65}`} fill="none" stroke="#fff" strokeWidth={Math.max(1.5, r / 10)} strokeLinecap="round" />
          {c && <Char c={c} x={x} y={y + 1} size={r * 1.05} fill="var(--scene-text)" />}
        </g>
      ))}
      <Rough id={id} />
    </>
  );
}

function DefenderScene({ id }: { id: string }) {
  return (
    <>
      <circle cx="84" cy="70" r="17" fill="var(--scene-sun)" opacity="0.8" />
      {[
        [40, 112], [118, 34], [150, 98], [214, 30], [238, 118], [316, 74], [66, 140], [296, 140], [190, 62], [330, 32],
      ].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4}Z`} fill="var(--scene-ink)" opacity="0.65" />
      ))}
      <Hills />
      {/* Aliens carrying characters, as in the game */}
      {[
        ['木', 238, 50],
        ['山', 286, 96],
        ['水', 146, 46],
      ].map(([c, x, y]) => (
        <g key={c} transform={`translate(${x} ${y})`}>
          <path d="M-13 -9 A13 12 0 0 1 13 -9Z" fill="#a99ad8" />
          <circle cy="-14" r="4" fill="#fffdf5" />
          <circle cy="-13.5" r="2" fill="#14213d" />
          <ellipse cy="-7" rx="26" ry="6" fill="#5b4b9e" />
          <rect x="-17" y="-5" width="34" height="27" rx="7" fill="#fffdf5" stroke="#5b4b9e" strokeWidth="1.5" />
          <Char c={String(c)} y={9} size={18} fill="#14213d" />
        </g>
      ))}
      {/* A paper-kite ship with ribbon tails, firing upwards */}
      <g transform="translate(172 126) rotate(38)">
        <g filter={`url(#${id}-rough)`}>
          <path d="M0 -36 L30 14 L0 6 L-30 14Z" fill="#c2410c" />
          <path d="M0 -36 L11 16 L0 26 L-11 16Z" fill="#f5e6c8" stroke="#7c2d12" strokeWidth="2" />
          <path d="M-6 24 q-10 14 2 26 M6 24 q12 12 0 28" fill="none" stroke="#d97706" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cy="-2" r="7" fill="#b91c1c" />
        <Char c="中" y={-1.5} size={9} fill="#fdf2e3" />
        <path d="M0 -46 v-14 M0 -68 v-12" stroke="var(--scene-stroke)" strokeWidth="4" strokeLinecap="round" />
      </g>
      <Rough id={id} />
    </>
  );
}

function LauncherScene({ id }: { id: string }) {
  return (
    <>
      <circle cx="104" cy="44" r="16" fill="var(--scene-sun)" opacity="0.8" />
      <Hills />
      <path d="M0 158 Q120 148 220 156 T360 152 V180 H0Z" fill="var(--scene-snake)" opacity="0.75" />
      {/* Flight path */}
      <path d="M118 74 C160 34 220 36 258 84" fill="none" stroke="var(--scene-ink)" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 13" />
      <g filter={`url(#${id}-rough)`}>
        {/* Bamboo slingshot */}
        <path d="M94 160 V116 L72 74 M94 116 L118 76" fill="none" stroke="#8a6a2f" strokeWidth="11" strokeLinecap="round" />
        <path d="M89 140 h10 M78 87 l9 -5 M103 98 l10 5" stroke="#4d3a18" strokeWidth="3" strokeLinecap="round" />
        <path d="M72 76 Q92 96 118 78" fill="none" stroke="#3f2a1d" strokeWidth="3.5" />
        {/* Wooden stack */}
        <g fill="#b98a4e" stroke="#6b4a22" strokeWidth="2">
          <rect x="244" y="126" width="12" height="30" />
          <rect x="294" y="126" width="12" height="30" />
          <rect x="236" y="116" width="78" height="11" />
        </g>
        {/* A round red bird in flight */}
        <g transform="translate(160 54) rotate(-10)">
          <path d="M-18 -2 l-13 -8 3 10 -5 8Z" fill="#9f1d1d" />
          <circle r="19" fill="#d63c35" />
          <path d="M-13 10 Q2 22 15 9 Q2 13 -13 10Z" fill="#f4b7a8" />
          <path d="M-4 -18 q0 -12 9 -13 q-5 6 -1 13Z" fill="#d63c35" />
          <circle cx="4" cy="-5" r="5" fill="#fffdf5" />
          <circle cx="5.5" cy="-4.5" r="2.4" fill="#14213d" />
          <path d="M-3 -13 l13 4" stroke="#14213d" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14 0 l12 3 -12 6Z" fill="#e9a53b" />
        </g>
      </g>
      <Seal c="目" x={275} y={101} size={30} />
      <Rough id={id} />
    </>
  );
}

const SCENES: Record<string, (props: { id: string }) => React.ReactNode> = {
  'hanzi-snake': SnakeScene,
  'hanzi-slash': SlashScene,
  'word-pop': PopScene,
  'star-defenders': DefenderScene,
  'pinyin-launcher': LauncherScene,
};

export const hasScene = (slug: string) => slug in SCENES;

export function CardScene({ slug, className = '' }: { slug: string; className?: string }) {
  const id = useId();
  const Scene = SCENES[slug];
  if (!Scene) return null;
  return (
    <svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden className={`card-scene ${className}`}>
      <Scene id={id} />
    </svg>
  );
}
