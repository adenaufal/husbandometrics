import React from 'react';
import type { SeriesPoint } from '../../lib/board';

interface SparklineProps {
  series: SeriesPoint[];
  /** One vertical scale for every row on the board. */
  domain: [number, number];
  /** One time axis for every row, in ms, so a short history looks short. */
  range: [number, number];
  /** A methodology event to tick on every row: MyAnimeList's first reading. */
  markAt?: number | null;
  width?: number;
  height?: number;
}

/**
 * A word-sized line of every total the character has had. Each row is drawn
 * on the board's shared scale - scaled to its own range, a 0.2-point wobble
 * would look as steep as a 16-point fall.
 */
const Sparkline: React.FC<SparklineProps> = ({
  series,
  domain,
  range,
  markAt = null,
  width = 72,
  height = 20,
}) => {
  if (series.length === 0) return null;

  const pad = 2;
  const [start, end] = range;
  const [low, high] = domain;
  const x = (time: number) => pad + ((time - start) / Math.max(1, end - start)) * (width - pad * 2);
  const y = (value: number) =>
    pad + (1 - (value - low) / Math.max(1e-6, high - low)) * (height - pad * 2);

  const points = series.map((point) => [x(point.date.getTime()), y(point.total)] as const);
  const path = points
    .map(([px, py], index) => `${index === 0 ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`)
    .join(' ');
  const [lastX, lastY] = points[points.length - 1];
  const tick = markAt === null ? null : Math.round(x(markAt)) + 0.5;

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="block overflow-visible"
    >
      {tick !== null && tick > 0 && tick < width && (
        <line
          x1={tick}
          x2={tick}
          y1={0}
          y2={height}
          strokeWidth={1}
          className="stroke-ledger-rule-light dark:stroke-ledger-rule-dark"
        />
      )}
      {points.length > 1 && (
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.25}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      <circle cx={lastX} cy={lastY} r={1.9} fill="currentColor" />
    </svg>
  );
};

export default Sparkline;
