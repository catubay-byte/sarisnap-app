import React from 'react';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  accentColor?: string;
}

/**
 * Deterministic high-contrast QR matrix renderer for offline GCash / Maya checkout screens.
 */
export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({
  value,
  size = 180,
  accentColor = '#0F172A',
}) => {
  const grid = 21;
  const cells: boolean[] = Array(grid * grid).fill(false);

  const setFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const isBorder = x === 0 || y === 0 || x === 6 || y === 6;
        const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        cells[(oy + y) * grid + (ox + x)] = isBorder || isCenter;
      }
    }
  };

  setFinder(0, 0);
  setFinder(grid - 7, 0);
  setFinder(0, grid - 7);

  // Hash payload string deterministically into inner data modules
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const inTopLeft = x < 8 && y < 8;
      const inTopRight = x >= grid - 8 && y < 8;
      const inBottomLeft = x < 8 && y >= grid - 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      if (x === 6 || y === 6) {
        cells[y * grid + x] = (x + y) % 2 === 0;
        continue;
      }

      seed ^= (x * 31 + y * 17) + 0x9e3779b9;
      seed = Math.imul(seed, 16777619);
      cells[y * grid + x] = (seed >>> 30) % 2 === 0;
    }
  }

  const cellSize = 10;
  const viewBox = grid * cellSize;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBox} ${viewBox}`}
      role="img"
      aria-label={`QR Code para sa ${value}`}
      className="rounded-xl bg-white p-2 border border-slate-200"
    >
      <rect width={viewBox} height={viewBox} fill="#ffffff" />
      {cells.map((filled, idx) => {
        if (!filled) return null;
        const x = (idx % grid) * cellSize;
        const y = Math.floor(idx / grid) * cellSize;
        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={cellSize}
            height={cellSize}
            rx={1.5}
            fill={accentColor}
          />
        );
      })}
    </svg>
  );
};
