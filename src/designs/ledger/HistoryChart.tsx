import React, { useMemo } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import type { SeriesPoint } from '../../lib/board';
import { useElementWidth } from './hooks';
import { formatDay, formatShortDate, two } from './format';
import { useLedgerCopy } from './strings';
import { figure, ink, inverted } from './tokens';

export interface ChartMark {
  at: number;
  label: string;
}

const HEIGHT = 208;
const Y_AXIS_WIDTH = 46;
const MARGIN = { top: 26, right: 18, bottom: 2, left: 0 };

/**
 * Zoom to the character's own range, but never to less than two points: a
 * 0.07-point wobble should look flat, because it is.
 */
const niceScale = (low: number, high: number) => {
  const centre = (low + high) / 2;
  const half = Math.max(((high - low) / 2) * 1.25, 1);
  const from = centre - half;
  const to = centre + half;
  const steps = [0.25, 0.5, 1, 2, 2.5, 5, 10, 20];
  const step = steps.find((candidate) => (to - from) / candidate <= 4) ?? 20;
  const start = Math.floor(from / step) * step;
  const end = Math.ceil(to / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + 1e-9; value += step) ticks.push(Number(value.toFixed(2)));
  return {
    domain: [start, end] as [number, number],
    ticks,
    decimals: step >= 1 ? 0 : step >= 0.5 ? 1 : 2,
  };
};

/** Label actual reading dates, newest first, skipping any that would collide. */
const dateTicks = (times: number[], plotWidth: number, minGap = 62) => {
  if (times.length === 0) return [];
  const start = times[0];
  const span = Math.max(1, times[times.length - 1] - start);
  const x = (time: number) => ((time - start) / span) * plotWidth;
  const chosen: number[] = [];
  for (let index = times.length - 1; index >= 0; index -= 1) {
    const previous = chosen[chosen.length - 1];
    if (previous === undefined || x(previous) - x(times[index]) >= minGap) chosen.push(times[index]);
  }
  return chosen.reverse();
};

const HistoryChart: React.FC<{ series: SeriesPoint[]; marks: ChartMark[] }> = ({ series, marks }) => {
  const { language } = useLedgerCopy();
  const [measure, width] = useElementWidth<HTMLDivElement>();

  const data = useMemo(
    () => series.map((point) => ({ t: point.date.getTime(), total: point.total })),
    [series],
  );
  const scale = useMemo(() => {
    const totals = data.map((point) => point.total);
    return niceScale(Math.min(...totals), Math.max(...totals));
  }, [data]);

  if (data.length === 0) return null;

  const plotWidth = Math.max(0, width - Y_AXIS_WIDTH - MARGIN.right - 16);
  const ticks = dateTicks(
    data.map((point) => point.t),
    plotWidth,
  );

  return (
    <div ref={measure} className={`ledger-chart h-[208px] w-full ${ink}`}>
      {width > 0 && (
        <LineChart width={width} height={HEIGHT} data={data} margin={MARGIN}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[data[0].t, data[data.length - 1].t]}
            ticks={ticks}
            tickFormatter={(value: number) => formatDay(new Date(value), language)}
            tickLine={false}
            tickMargin={8}
            padding={{ left: 8, right: 8 }}
          />
          <YAxis
            domain={scale.domain}
            ticks={scale.ticks}
            width={Y_AXIS_WIDTH}
            tickFormatter={(value: number) => Number(value).toFixed(scale.decimals)}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            allowDataOverflow
          />
          {marks.map((mark) => (
            <ReferenceLine
              key={mark.at}
              x={mark.at}
              strokeDasharray="3 3"
              label={(props: { viewBox?: { x?: number; y?: number } }) => (
                <text
                  x={(props.viewBox?.x ?? 0) + 6}
                  y={(props.viewBox?.y ?? 0) - 9}
                  className="fill-ledger-muted-light font-ledger-mono text-[10px] dark:fill-ledger-muted-dark"
                >
                  {mark.label}
                </text>
              )}
            />
          ))}
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'currentColor', strokeOpacity: 0.3 }}
            content={({ active, payload }) => {
              const point = active ? (payload?.[0]?.payload as { t: number; total: number } | undefined) : undefined;
              if (!point) return null;
              return (
                <div className={`${inverted} ${figure} whitespace-nowrap px-2 py-1 text-[11px]`}>
                  {formatShortDate(new Date(point.t), language)} · {two(point.total)}
                </div>
              );
            }}
          />
          <Line
            type="linear"
            dataKey="total"
            stroke="currentColor"
            strokeWidth={1.5}
            dot={{ r: 2.5, strokeWidth: 0, fill: 'currentColor' }}
            activeDot={{ r: 4, strokeWidth: 0, fill: 'currentColor' }}
            isAnimationActive={false}
          />
        </LineChart>
      )}
    </div>
  );
};

export default HistoryChart;
