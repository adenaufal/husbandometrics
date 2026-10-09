import React, { useMemo, useState } from 'react';
import { METRIC_SOURCES, type Character } from '../../types';
import { useElementWidth } from './hooks';
import { two } from './format';
import { useLedgerCopy } from './strings';
import { figure, inverted, label, muted } from './tokens';

interface StripPlotProps {
  characters: Character[];
  scoreFor: (character: Character) => number;
  /** Characters in the current filter; null when nothing is filtered. */
  activeIds: Set<string> | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const R = 4;
const LANE = 9.5;
const LABEL_BAND = 52;
const PAD_X = 12;

interface Dot {
  character: Character;
  value: number;
  x: number;
  y: number;
  full: boolean;
}

/**
 * Every total on one axis. The point is the clustering: most of the board sits
 * within a few points of its neighbours, which a ranking alone hides. Dots that
 * would overlap are stacked into lanes in rank order - a deterministic layout,
 * so the picture is the same on every visit.
 *
 * A total averaged over two sources must not look as solid as one averaged
 * over four, so those dots are drawn open.
 */
const StripPlot: React.FC<StripPlotProps> = ({
  characters,
  scoreFor,
  activeIds,
  selectedId,
  onSelect,
}) => {
  const { s } = useLedgerCopy();
  const [measure, width] = useElementWidth<HTMLDivElement>();
  const [hoverId, setHoverId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const values = characters.map(scoreFor).sort((a, b) => a - b);
    const n = values.length;
    if (n === 0) return null;
    const median = n % 2 ? values[(n - 1) / 2] : (values[n / 2 - 1] + values[n / 2]) / 2;
    const low = Math.floor(values[0]);
    const high = Math.ceil(values[n - 1]);
    const partial = characters.filter((character) => character.measured_sources.length < METRIC_SOURCES.length);
    const coverages = partial.map((character) => character.measured_sources.length);
    return {
      median,
      min: values[0],
      max: values[n - 1],
      low,
      high: high > low ? high : low + 1,
      full: n - partial.length,
      partial: partial.length,
      partialRange:
        coverages.length === 0
          ? ''
          : Math.min(...coverages) === Math.max(...coverages)
            ? String(Math.min(...coverages))
            : `${Math.min(...coverages)}–${Math.max(...coverages)}`,
    };
  }, [characters, scoreFor]);

  const layout = useMemo(() => {
    if (!stats || width === 0) return null;
    const plotWidth = width - PAD_X * 2;
    const x = (value: number) => PAD_X + ((value - stats.low) / (stats.high - stats.low)) * plotWidth;

    // Rank order, so the leaders take the centre lane.
    const ordered = characters
      .map((character) => ({ character, value: scoreFor(character) }))
      .sort((a, b) => b.value - a.value || a.character.rank - b.character.rank);

    const lanes = new Map<number, number[]>();
    const minGap = R * 2 + 1;
    let deepest = 0;
    const placed = ordered.map(({ character, value }) => {
      const px = x(value);
      let lane = 0;
      for (let step = 0; step < 60; step += 1) {
        const candidate = step === 0 ? 0 : step % 2 ? -Math.ceil(step / 2) : step / 2;
        const taken = lanes.get(candidate) ?? [];
        if (taken.every((other) => Math.abs(other - px) >= minGap)) {
          lane = candidate;
          break;
        }
      }
      lanes.set(lane, [...(lanes.get(lane) ?? []), px]);
      deepest = Math.max(deepest, Math.abs(lane));
      return { character, value, x: px, lane };
    });

    const half = deepest * LANE + R + 4;
    const centre = LABEL_BAND + half;
    const axis = centre + half + 6;
    const dots: Dot[] = placed.map((dot) => ({
      character: dot.character,
      value: dot.value,
      x: dot.x,
      y: centre + dot.lane * LANE,
      full: dot.character.measured_sources.length === METRIC_SOURCES.length,
    }));

    const ticks: number[] = [];
    for (let tick = Math.ceil(stats.low / 5) * 5; tick <= stats.high; tick += 5) ticks.push(tick);

    return { x, dots, centre, half, axis, height: axis + 44, ticks, leaders: dots.slice(0, 3) };
  }, [characters, scoreFor, stats, width]);

  const byId = useMemo(
    () => new Map(layout?.dots.map((dot) => [dot.character.id, dot]) ?? []),
    [layout],
  );

  if (!stats) return null;

  const hover = hoverId ? byId.get(hoverId) ?? null : null;
  const selected = selectedId ? byId.get(selectedId) ?? null : null;

  const nearest = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!layout) return null;
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left;
    const py = event.clientY - box.top;
    let best: Dot | null = null;
    let bestDistance = 14 * 14;
    layout.dots.forEach((dot) => {
      const distance = (dot.x - px) ** 2 + (dot.y - py) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = dot;
      }
    });
    return best as Dot | null;
  };

  const summary = s('plotSummary', {
    count: characters.length,
    min: two(stats.min),
    max: two(stats.max),
    median: two(stats.median),
  });

  const inkFill = 'fill-ledger-ink-light dark:fill-ledger-ink-dark';
  const inkStroke = 'stroke-ledger-ink-light dark:stroke-ledger-ink-dark';
  const faintFill = 'fill-ledger-faint-light dark:fill-ledger-faint-dark';
  const faintStroke = 'stroke-ledger-faint-light dark:stroke-ledger-faint-dark';
  const groundFill = 'fill-ledger-paper-light dark:fill-ledger-paper-dark';

  return (
    <figure className="m-0">
      <figcaption className="flex items-baseline justify-between gap-4">
        <span className={label}>{s('distribution')}</span>
        <span className={`${figure} text-[10.5px] ${muted}`}>n = {characters.length}</span>
      </figcaption>

      <div ref={measure} className="relative mt-2" style={{ height: layout?.height ?? 178 }}>
        {layout && (
          <svg
            role="img"
            aria-label={summary}
            width={width}
            height={layout.height}
            className="block cursor-pointer select-none overflow-visible"
            onMouseMove={(event) => setHoverId(nearest(event)?.character.id ?? null)}
            onMouseLeave={() => setHoverId(null)}
            onClick={(event) => {
              const dot = nearest(event);
              if (dot) onSelect(dot.character.id);
            }}
          >
            <title>{summary}</title>

            {/* Median: a hairline through the swarm, labelled under the axis. */}
            <line
              x1={Math.round(layout.x(stats.median)) + 0.5}
              x2={Math.round(layout.x(stats.median)) + 0.5}
              y1={layout.centre - layout.half}
              y2={layout.axis + 26}
              strokeDasharray="2 2"
              className="stroke-ledger-muted-light dark:stroke-ledger-muted-dark"
            />

            {/* The axis, ticked every five points. */}
            <line x1={PAD_X} x2={width - PAD_X} y1={layout.axis + 0.5} y2={layout.axis + 0.5} className={inkStroke} />
            {layout.ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={Math.round(layout.x(tick)) + 0.5}
                  x2={Math.round(layout.x(tick)) + 0.5}
                  y1={layout.axis}
                  y2={layout.axis + 4}
                  className={inkStroke}
                />
                <text
                  x={layout.x(tick)}
                  y={layout.axis + 16}
                  textAnchor="middle"
                  className="fill-ledger-muted-light font-ledger-mono text-[10px] dark:fill-ledger-muted-dark"
                >
                  {tick}
                </text>
              </g>
            ))}
            <text
              x={layout.x(stats.median)}
              y={layout.axis + 38}
              textAnchor="middle"
              className={`${inkFill} font-ledger-mono text-[10px] font-medium uppercase tracking-[0.06em]`}
            >
              {s('median')} {two(stats.median)}
            </text>
            <text
              x={PAD_X}
              y={layout.axis + 38}
              className="fill-ledger-muted-light font-ledger-mono text-[10px] uppercase tracking-[0.06em] dark:fill-ledger-muted-dark"
            >
              {s('distributionAxis')} →
            </text>

            {/* Dots. Outside the current filter they fade to `faint`, so the
                filtered few can be read against the whole board. */}
            {layout.dots.map((dot) => {
              const active = !activeIds || activeIds.has(dot.character.id);
              const className = dot.full
                ? active
                  ? inkFill
                  : faintFill
                : `${groundFill} ${active ? inkStroke : faintStroke}`;
              return (
                <circle
                  key={dot.character.id}
                  cx={dot.x}
                  cy={dot.y}
                  r={dot.full ? R : R - 0.6}
                  strokeWidth={dot.full ? 0 : 1.2}
                  className={className}
                />
              );
            })}

            {[selected, hover].map(
              (dot, index) =>
                dot && (
                  <circle
                    key={index}
                    cx={dot.x}
                    cy={dot.y}
                    r={R + 3.5}
                    fill="none"
                    strokeWidth={1.25}
                    className={inkStroke}
                  />
                ),
            )}

            <Leaders layout={layout} width={width} />
          </svg>
        )}

        {hover && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 whitespace-nowrap px-2 py-1 ${inverted} ${figure} text-[11px]`}
            style={{
              left: Math.min(Math.max(hover.x, 96), Math.max(96, width - 96)),
              top: hover.y - 13,
              transform: 'translate(-50%, -100%)',
            }}
          >
            {s('no')} {hover.character.rank}
            <span className="mx-1.5 font-ledger-serif text-[13px] font-medium">{hover.character.name}</span>
            {two(hover.value)}
          </div>
        )}
      </div>

      <p className={`mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 ${figure} text-[10.5px] ${muted}`}>
        <span className="inline-flex items-center gap-1.5">
          <svg aria-hidden="true" width="9" height="9" viewBox="0 0 9 9">
            <circle cx="4.5" cy="4.5" r="4" className={inkFill} />
          </svg>
          {s('legendFull')} <span className="text-ledger-ink-light dark:text-ledger-ink-dark">{stats.full}</span>
        </span>
        {stats.partial > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <svg aria-hidden="true" width="9" height="9" viewBox="0 0 9 9">
              <circle cx="4.5" cy="4.5" r="3.4" strokeWidth="1.2" className={`${groundFill} ${inkStroke}`} />
            </svg>
            {s('legendPartial', { range: stats.partialRange })}{' '}
            <span className="text-ledger-ink-light dark:text-ledger-ink-dark">{stats.partial}</span>
          </span>
        )}
      </p>
    </figure>
  );
};

/**
 * The top three sit within a point of each other at the right-hand end, too
 * close to label one by one, so they are named together in a small table with
 * a bracket over their dots.
 */
const Leaders: React.FC<{
  layout: { leaders: Dot[] };
  width: number;
}> = ({ layout, width }) => {
  const { leaders } = layout;
  if (leaders.length === 0) return null;

  const blockWidth = 176;
  const right = width - PAD_X;
  const left = right - blockWidth;
  const lineHeight = 14;

  const xs = leaders.map((dot) => dot.x);
  const ys = leaders.map((dot) => dot.y);
  const bracketY = Math.round(Math.min(...ys) - R - 6) + 0.5;
  const from = Math.round(Math.min(...xs) - R - 1) + 0.5;
  const to = Math.round(Math.max(...xs) + R + 1) + 0.5;
  const stemX = Math.round((from + to) / 2) + 0.5;
  const blockBottom = leaders.length * lineHeight + 4;

  return (
    <g>
      {leaders.map((dot, index) => (
        <g key={dot.character.id}>
          <text
            x={left}
            y={(index + 1) * lineHeight - 2}
            className="fill-ledger-muted-light font-ledger-mono text-[10px] dark:fill-ledger-muted-dark"
          >
            {dot.character.rank}
          </text>
          <text
            x={left + 16}
            y={(index + 1) * lineHeight - 2}
            className="fill-ledger-ink-light font-ledger-serif text-[13px] font-medium dark:fill-ledger-ink-dark"
          >
            {dot.character.name}
          </text>
          <text
            x={right}
            y={(index + 1) * lineHeight - 2}
            textAnchor="end"
            className="fill-ledger-ink-light font-ledger-mono text-[10.5px] dark:fill-ledger-ink-dark"
          >
            {two(dot.value)}
          </text>
        </g>
      ))}
      <path
        d={`M${from} ${bracketY + 3} V${bracketY} H${to} V${bracketY + 3} M${stemX} ${bracketY} V${blockBottom}`}
        fill="none"
        strokeWidth={1}
        className="stroke-ledger-ink-light dark:stroke-ledger-ink-dark"
      />
    </g>
  );
};

export default StripPlot;
