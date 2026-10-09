import React from 'react';
import { METRIC_SOURCES, METRIC_SOURCE_LABELS, MetricSourceId, Trend } from '../../types';
import { useCopy } from './hooks';

interface PipsProps {
  measured: MetricSourceId[];
  size?: 'tile' | 'stage';
  /** Inside a tile the option's own label already says it; the pips stay silent. */
  silent?: boolean;
}

/**
 * Which of the four sources read this character, in source order. Filled is a
 * reading; a hollow ring is a source that returned none. A total averaged over
 * two sources must never look as settled as one averaged over four.
 */
export const SourcePips: React.FC<PipsProps> = ({ measured, size = 'tile', silent = false }) => {
  const copy = useCopy();
  const names = measured.map((source) => METRIC_SOURCE_LABELS[source]).join(', ');
  const label = copy.measuredBy(names || '—', measured.length, METRIC_SOURCES.length);

  return (
    <span
      className={`sel-pips sel-pips--${size}`}
      {...(silent ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label, title: label })}
    >
      {METRIC_SOURCES.map((source) => (
        <span key={source} className="sel-pip" data-on={measured.includes(source) || undefined} />
      ))}
    </span>
  );
};

/**
 * ▲ / ▼, drawn rather than typed: Mona Sans has no geometric triangles and a
 * fallback glyph would sit on a different baseline in every browser.
 */
export const TrendMark: React.FC<{ trend: Trend; className?: string }> = ({ trend, className = '' }) => {
  if (trend === Trend.STABLE) return null;
  const rising = trend === Trend.RISING;
  return (
    <svg
      viewBox="0 0 8 7"
      aria-hidden
      className={`sel-trend ${rising ? 'text-sel-up' : 'text-sel-down'} ${className}`}
    >
      <path d={rising ? 'M4 0 8 7H0z' : 'M0 0h8L4 7z'} fill="currentColor" />
    </svg>
  );
};
