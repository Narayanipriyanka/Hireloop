import React from 'react';

const GRADIENTS = [
  '#7C5CFF,#22D3EE',
  '#F472B6,#F59E0B',
  '#34D399,#22D3EE',
  '#60A5FA,#7C5CFF',
  '#F59E0B,#EF4444',
  '#A78BFA,#F472B6',
  '#22D3EE,#34D399',
];

export function HireloopLogo() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="lgx" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#7C5CFF" />
          <stop offset="1" stopColor="#22D3EE" />
        </linearGradient>
      </defs>
      <path d="M16 1.5l12.6 7.25v14.5L16 30.5 3.4 23.25V8.75z" fill="url(#lgx)" />
      <path d="M11 22V10M21 22V10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M11 16c3-5 7 5 10 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="25" cy="7" r="3.2" fill="#22D3EE" stroke="#fff" strokeWidth="1.6" />
    </svg>
  );
}

export function Avatar({ name, index = 0, size = 36 }: { name: string; index?: number; size?: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  const grad = GRADIENTS[Math.abs(index) % GRADIENTS.length];
  return (
    <span
      className="av"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, ${grad})`,
      }}
    >
      {initials || 'U'}
    </span>
  );
}

export function PanelistPic({ index = 0, size = 44 }: { index?: number; size?: number }) {
  const grad = GRADIENTS[Math.abs(index) % GRADIENTS.length].split(',');
  const gradId = `pg-${index}-${size}`;
  return (
    <svg className="pic" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={grad[0]} />
          <stop offset="1" stopColor={grad[1]} />
        </linearGradient>
      </defs>
      <rect width="48" height="48" fill={`url(#${gradId})`} />
      <circle cx="24" cy="19" r="8" fill="#fff" fillOpacity=".92" />
      <path d="M8 48c1-11 8-17 16-17s15 6 16 17z" fill="#fff" fillOpacity=".85" />
    </svg>
  );
}

export function ScoreRing({ score }: { score: number }) {
  return (
    <div
      className="ring"
      style={{ '--p': score } as React.CSSProperties}
      data-v={score}
    />
  );
}

export function Sparkline({ points }: { points: number[] }) {
  const pts = points.map((v, i) => `${i * 20},${30 - v * 0.28}`).join(' ');
  return (
    <svg viewBox="0 0 120 32" width="100%" height="32" aria-hidden="true">
      <polyline
        fill="none"
        stroke="url(#lgx)"
        strokeWidth="2.5"
        strokeLinecap="round"
        points={pts}
      />
    </svg>
  );
}
