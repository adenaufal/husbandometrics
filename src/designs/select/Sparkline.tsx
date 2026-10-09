import React, { useLayoutEffect, useRef, useState } from 'react';
import type { SeriesPoint } from '../../lib/board';
import { useTranslation } from '../../lib/i18n';
import { useCopy } from './hooks';
import { formatDay, formatDayShort } from './format';

interface SparklineProps {
  series: SeriesPoint[];
  /** The board's shared vertical scale. Every character is drawn against it. */
  domain: [number, number];
  /** The day a late source (MyAnimeList) was first read, when it bears on this line. */
  marker: string | null;
}

const HEIGHT = 52;
const PAD_X = 4;
const PAD_Y = 4;
/** Room on the left for the scale's two tick labels. */
const GUTTER = 20;

/**
 * The total at every reading, placed by date so irregular gaps between refreshes
 * stay visible. The vertical scale is the board's, not this character's: a
 * 0.2-point wobble must not be drawn as steeply as a 16-point fall.
 */
const Sparkline: React.FC<SparklineProps> = ({ series, domain, marker }) => {
  const copy = useCopy();
  const { language, t } = useTranslation();
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const measure = () => setWidth(frame.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  if (series.length < 2) {
    return (
      <div className="sel-spark">
        <p className="sel-caps text-sel-muted">{copy.readings}</p>
        <p className="mt-2 text-[12px] leading-snug text-sel-muted">{t('noTrendYet')}</p>
      </div>
    );
  }

  const [low, high] = domain;
  const first = series[0];
  const last = series[series.length - 1];
  const start = first.date.getTime();
  const span = Math.max(1, last.date.getTime() - start);
  const plotWidth = Math.max(0, width - GUTTER - PAD_X * 2);
  const x = (date: Date) => GUTTER + PAD_X + ((date.getTime() - start) / span) * plotWidth;
  const y = (value: number) =>
    PAD_Y + ((high - Math.min(high, Math.max(low, value))) / (high - low || 1)) * (HEIGHT - PAD_Y * 2);

  const path = series
    .map((point, index) => `${index ? 'L' : 'M'}${x(point.date).toFixed(2)} ${y(point.total).toFixed(2)}`)
    .join('');

  const lowest = series.reduce((min, point) => (point.total < min.total ? point : min), first);
  const highest = series.reduce((max, point) => (point.total > max.total ? point : max), first);

  const markerDate = marker ? new Date(`${marker}T00:00:00Z`) : null;
  const showMarker =
    markerDate !== null && markerDate.getTime() > start && markerDate.getTime() <= last.date.getTime();

  const nearest = (clientX: number) => {
    const frame = frameRef.current;
    if (!frame) return null;
    const offset = clientX - frame.getBoundingClientRect().left;
    let best = 0;
    series.forEach((point, index) => {
      if (Math.abs(x(point.date) - offset) < Math.abs(x(series[best].date) - offset)) best = index;
    });
    return best;
  };

  const focused = active === null ? null : series[active];
  const summary = copy.readingsSummary(
    formatDay(first.label, language),
    formatDay(last.label, language),
    lowest.total.toFixed(2),
    highest.total.toFixed(2),
  );

  return (
    <div className="sel-spark">
      <div className="flex items-baseline justify-between gap-2 whitespace-nowrap">
        <p className="sel-caps text-sel-muted">{copy.readings}</p>
        <p className="sel-spark-scale" title={copy.scale(low, high)}>
          {copy.sharedScale}
        </p>
      </div>

      <div
        ref={frameRef}
        className="sel-spark-frame"
        tabIndex={0}
        role="group"
        aria-label={summary}
        onPointerMove={(event) => setActive(nearest(event.clientX))}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          event.stopPropagation();
          setActive((current) => {
            const from = current ?? series.length;
            const next = from + (event.key === 'ArrowRight' ? 1 : -1);
            return Math.min(series.length - 1, Math.max(0, next));
          });
        }}
      >
        {/* The marker label sits in its own strip above the plot so it never
            collides with the line or with the date labels below. */}
        <div className="sel-spark-strip" aria-hidden>
          {showMarker && width > 0 && (
            <span className="sel-spark-marker-label" style={{ left: x(markerDate!) }}>
              {copy.malMarker}
            </span>
          )}
        </div>

        {width > 0 && (
          <svg width={width} height={HEIGHT} className="block overflow-visible" aria-hidden>
            <line x1={GUTTER} x2={width} y1={0.5} y2={0.5} className="sel-spark-rule" />
            <line x1={GUTTER} x2={width} y1={HEIGHT - 0.5} y2={HEIGHT - 0.5} className="sel-spark-rule" />
            <text x={0} y={7} className="sel-spark-tick">
              {high}
            </text>
            <text x={0} y={HEIGHT} className="sel-spark-tick">
              {low}
            </text>
            {showMarker && (
              <line
                x1={x(markerDate!)}
                x2={x(markerDate!)}
                y1={0}
                y2={HEIGHT}
                className="sel-spark-marker"
              />
            )}
            {focused && (
              <line
                x1={x(focused.date)}
                x2={x(focused.date)}
                y1={0}
                y2={HEIGHT}
                className="sel-spark-cross"
              />
            )}
            <path d={path} className="sel-spark-line" />
            {series.map((point) => (
              <circle
                key={point.label}
                cx={x(point.date)}
                cy={y(point.total)}
                r={point === lowest || point === highest ? 2.25 : 1.25}
                className={point === lowest || point === highest ? 'sel-spark-extreme' : 'sel-spark-dot'}
              />
            ))}
            <circle cx={x(last.date)} cy={y(last.total)} r={3.25} className="sel-spark-end" />
            {focused && (
              <circle cx={x(focused.date)} cy={y(focused.total)} r={3.25} className="sel-spark-end" />
            )}
          </svg>
        )}

        <div
          className="mt-1.5 flex justify-between text-[10px] leading-none text-sel-muted tabular-nums"
          style={{ paddingLeft: GUTTER }}
          aria-hidden
        >
          <span>{formatDayShort(first.label, language)}</span>
          <span>{formatDayShort(last.label, language)}</span>
        </div>
      </div>

      <p className="mt-2 text-[11px] leading-snug text-sel-muted tabular-nums" aria-live="polite">
        {focused ? (
          <>
            {formatDay(focused.label, language)}
            <span className="mx-1.5 text-sel-faint" aria-hidden>
              ·
            </span>
            <span className="text-sel-ink">{focused.total.toFixed(2)}</span>
          </>
        ) : (
          <>
            {copy.low} <span className="text-sel-ink">{lowest.total.toFixed(2)}</span>
            <span className="mx-1.5 text-sel-faint" aria-hidden>
              ·
            </span>
            {copy.high} <span className="text-sel-ink">{highest.total.toFixed(2)}</span>
          </>
        )}
      </p>

      {showMarker && <p className="sr-only">{copy.malNote(formatDay(marker!, language))}</p>}
    </div>
  );
};

export default Sparkline;
