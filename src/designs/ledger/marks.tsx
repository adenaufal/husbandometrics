import React from 'react';
import {
  Character,
  METRIC_SOURCES,
  METRIC_SOURCE_LABELS,
  Trend,
  type MetricSourceId,
} from '../../types';
import { formatCompact, formatCount } from '../../lib/board';
import { two } from './format';
import { SOURCE_CODE, useLedgerCopy } from './strings';
import { downText, figure, inkBg, muted, upText } from './tokens';

export type Figures = 'raw' | 'scores';

/** Four squares in source order: filled where the source returned a reading. */
export const Coverage: React.FC<{ measured: MetricSourceId[]; size?: number }> = ({
  measured,
  size = 6,
}) => {
  const { s } = useLedgerCopy();
  const names = METRIC_SOURCES.filter((source) => measured.includes(source))
    .map((source) => METRIC_SOURCE_LABELS[source])
    .join(', ');
  const text = `${s('coverage', { n: measured.length })}: ${names}`;

  return (
    <span role="img" aria-label={text} title={text} className="inline-flex items-center gap-[3px]">
      {METRIC_SOURCES.map((source) => (
        <span
          key={source}
          style={{ width: size, height: size }}
          className={
            measured.includes(source)
              ? inkBg
              : 'border border-ledger-faint-light dark:border-ledger-faint-dark'
          }
        />
      ))}
    </span>
  );
};

/** The reading every other score on a source is measured against. */
export const PeakTag: React.FC<{ source: MetricSourceId }> = ({ source }) => {
  const { s } = useLedgerCopy();
  return (
    <abbr
      title={s('peakTitle', { source: METRIC_SOURCE_LABELS[source] })}
      className="mr-1.5 inline-block border border-current px-[3px] py-[2px] align-[1px] font-ledger-mono text-[8.5px] font-medium uppercase not-italic leading-none tracking-[0.08em] no-underline"
    >
      {s('peak')}
    </abbr>
  );
};

/**
 * "Not measured": a hatched gap with the n/m label sitting on the row's own
 * ground. Screen readers get the words, not the abbreviation.
 */
export const NotMeasured: React.FC<{ inset?: string; className?: string }> = ({
  inset = 'inset-x-2 inset-y-[9px]',
  className = '',
}) => {
  const { s, t } = useLedgerCopy();
  return (
    <span className={`relative flex h-full items-center justify-end ${className}`}>
      <span aria-hidden="true" className={`ledger-hatch absolute ${inset}`} />
      <span
        aria-hidden="true"
        className={`ledger-nm-label relative px-1 ${figure} text-[11px] leading-[18px] ${muted}`}
      >
        {s('nm')}
      </span>
      <span className="sr-only">{t('notMeasured')}</span>
    </span>
  );
};

/** A small triangle beside movement beyond the ±1.5 threshold. */
export const TrendGlyph: React.FC<{ trend: Trend }> = ({ trend }) => {
  if (trend === Trend.STABLE) return null;
  const rising = trend === Trend.RISING;
  return (
    <svg
      aria-hidden="true"
      width="7"
      height="6"
      viewBox="0 0 7 6"
      className="mr-[5px] inline-block align-[1px]"
    >
      <path d={rising ? 'M3.5 0 7 6H0z' : 'M0 0h7L3.5 6z'} fill="currentColor" />
    </svg>
  );
};

export const trendTone = (trend: Trend) =>
  trend === Trend.RISING ? upText : trend === Trend.FALLING ? downText : muted;

/**
 * The four source figures as one line of fixed slots, for widths where the
 * four columns do not fit. Slots line up from row to row like a timetable.
 */
export const FigureSlots: React.FC<{
  character: Character;
  figures: Figures;
  compactNumbers?: boolean;
  className?: string;
}> = ({ character, figures, compactNumbers = false, className = '' }) => (
  <span className={`grid grid-cols-4 gap-x-1.5 ${className}`}>
    {METRIC_SOURCES.map((source) => {
      const score = character.scores[source];
      const count = character.counts?.[source] ?? null;
      if (score === null) {
        return (
          <span key={source} className="relative h-[18px]">
            <NotMeasured inset="inset-x-0 inset-y-[4px]" />
          </span>
        );
      }
      const value =
        figures === 'scores'
          ? two(score)
          : count === null
            ? '—'
            : compactNumbers
              ? formatCompact(count)
              : formatCount(count);
      return (
        <span
          key={source}
          title={`${METRIC_SOURCE_LABELS[source]}: ${value}`}
          className={`block text-right ${figure} text-[11px] leading-[18px]`}
        >
          <span className="sr-only">{METRIC_SOURCE_LABELS[source]} </span>
          {value}
        </span>
      );
    })}
  </span>
);

/** Column labels for FigureSlots, aligned to the same four slots. */
export const FigureSlotLabels: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span aria-hidden="true" className={`grid grid-cols-4 gap-x-1.5 ${className}`}>
    {METRIC_SOURCES.map((source) => (
      <span
        key={source}
        title={METRIC_SOURCE_LABELS[source]}
        className="block text-right font-ledger-mono text-[10px] font-medium uppercase tracking-[0.06em]"
      >
        {SOURCE_CODE[source]}
      </span>
    ))}
  </span>
);
