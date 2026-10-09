import React, { memo, useMemo } from 'react';
import {
  Character,
  METRIC_SOURCES,
  METRIC_SOURCE_LABELS,
  TimePeriod,
  type MetricSourceId,
} from '../../types';
import { formatCount, readingSeries, type BoardMovement, type BoardPeaks } from '../../lib/board';
import { useBoard } from '../../lib/board-context';
import { characterImage, handleImageError } from '../../lib/images';
import Sparkline from './Sparkline';
import { queryAll } from './hooks';
import {
  Coverage,
  FigureSlotLabels,
  FigureSlots,
  NotMeasured,
  PeakTag,
  TrendGlyph,
  trendTone,
  type Figures,
} from './marks';
import { TYPE_CODE, formatDay, formatShortDate, labelDate, nativeLang, signed, two } from './format';
import type { SortKey, SortState } from './sort';
import { useLedgerCopy, type LedgerCopy } from './strings';
import { figure, ink, label, muted } from './tokens';

export type TableMode = 'full' | 'wide' | 'docked' | 'compact' | 'stacked';

type ColumnId =
  | 'rank'
  | 'lw'
  | 'portrait'
  | 'character'
  | 'type'
  | MetricSourceId
  | 'sources'
  | 'coverage'
  | 'readings'
  | 'delta'
  | 'score';

/**
 * Which columns each width can carry. The table never scrolls sideways:
 * columns leave in order of how much they repeat something already on the row
 * (last week's rank, the sparkline, type, coverage), and the four source
 * columns fold into one line of slots before provenance is ever dropped.
 */
const COLUMNS: Record<TableMode, ColumnId[]> = {
  full: ['rank', 'lw', 'portrait', 'character', 'type', ...METRIC_SOURCES, 'coverage', 'readings', 'delta', 'score'],
  wide: ['rank', 'portrait', 'character', 'type', ...METRIC_SOURCES, 'coverage', 'delta', 'score'],
  docked: ['rank', 'portrait', 'character', ...METRIC_SOURCES, 'delta', 'score'],
  compact: ['rank', 'portrait', 'character', 'type', 'sources', 'delta', 'score'],
  stacked: ['rank', 'portrait', 'character', 'score'],
};

const isSource = (column: ColumnId): column is MetricSourceId =>
  (METRIC_SOURCES as readonly string[]).includes(column);

const columnWidth = (column: ColumnId, mode: TableMode): number | null => {
  if (mode === 'stacked') {
    return { rank: 30, portrait: 40, score: 66 }[column as 'rank' | 'portrait' | 'score'] ?? null;
  }
  if (isSource(column)) return mode === 'docked' ? (column === 'mal' ? 100 : 92) : column === 'mal' ? 112 : 104;
  const widths: Partial<Record<ColumnId, number>> = {
    rank: 52,
    lw: 48,
    portrait: 46,
    type: 56,
    sources: 252,
    coverage: 64,
    readings: 100,
    delta: 80,
    score: 88,
  };
  return widths[column] ?? null;
};

interface RowContext {
  columns: ColumnId[];
  mode: TableMode;
  figures: Figures;
  peaks: BoardPeaks;
  movement: BoardMovement;
  scoreFor: (character: Character) => number;
  domain: [number, number];
  range: [number, number];
  malAt: number | null;
  /** "28 Sep 2026": the board LW refers to. */
  previousDay: string;
  /** "28 Sep", for the LW column head. */
  previousDayShort: string;
  compactNumbers: boolean;
  /** False while the board is still being read. */
  hasData: boolean;
  copy: LedgerCopy;
}

interface IndexTableProps {
  rows: Character[];
  mode: TableMode;
  figures: Figures;
  compactNumbers: boolean;
  sort: SortState;
  onSort: (key: SortKey) => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onStep: (id: string) => void;
}

const IndexTable: React.FC<IndexTableProps> = ({
  rows,
  mode,
  figures,
  compactNumbers,
  sort,
  onSort,
  selectedId,
  onSelect,
  onStep,
}) => {
  const board = useBoard();
  const copy = useLedgerCopy();
  const { s, t, language } = copy;
  const columns = COLUMNS[mode];

  const range = useMemo<[number, number]>(() => {
    const start = board.readings.boardStart ? labelDate(board.readings.boardStart).getTime() : 0;
    const end = board.movement.currentLabel ? labelDate(board.movement.currentLabel).getTime() : 1;
    return [start, end];
  }, [board.readings.boardStart, board.movement.currentLabel]);

  const malStart = board.readings.lateStarts.find((entry) => entry.source === 'mal');

  const ctx = useMemo<RowContext>(
    () => ({
      columns,
      mode,
      figures,
      peaks: board.peaks,
      movement: board.movement,
      scoreFor: board.scoreFor,
      domain: board.domain,
      range,
      malAt: malStart ? labelDate(malStart.label).getTime() : null,
      previousDay: board.movement.previousLabel
        ? formatShortDate(labelDate(board.movement.previousLabel), language)
        : '',
      previousDayShort: board.movement.previousLabel
        ? formatDay(labelDate(board.movement.previousLabel), language)
        : '',
      compactNumbers,
      hasData: board.characters.length > 0,
      copy,
    }),
    [columns, mode, figures, board.peaks, board.movement, board.scoreFor, board.domain, range, malStart, language, compactNumbers, board.characters.length, copy],
  );

  const firstSource = columns.indexOf('anilist');
  const periodWord =
    board.timePeriod === TimePeriod.MONTH ? s('periodM') : board.timePeriod === TimePeriod.YEAR ? s('periodY') : s('periodW');

  // ↑ / ↓ walk the rows; with the spec sheet open they also move it along.
  const onKeyDown = (event: React.KeyboardEvent<HTMLTableSectionElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const current = (event.target as HTMLElement).closest<HTMLElement>('[data-ledger-open]');
    if (!current) return;
    const buttons = queryAll(event.currentTarget, '[data-ledger-open]');
    const next = buttons[buttons.indexOf(current) + (event.key === 'ArrowDown' ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest' });
    if (selectedId && next.dataset.ledgerOpen) onStep(next.dataset.ledgerOpen);
  };

  return (
    <table className="ledger-table table-fixed">
      <colgroup>
        {columns.map((column) => {
          const width = columnWidth(column, mode);
          return <col key={column} style={width ? { width } : undefined} />;
        })}
      </colgroup>

      <thead>
        {firstSource >= 0 && (
          <tr>
            {firstSource > 0 && <td colSpan={firstSource} />}
            <th colSpan={METRIC_SOURCES.length} scope="colgroup" className="px-2 pt-3 text-left font-normal">
              <span className={`ledger-group-cell block pb-1.5 ${label} ${ink}`}>
                {figures === 'raw' ? s('groupRaw') : s('groupScores')}
              </span>
            </th>
            {columns.length - firstSource - METRIC_SOURCES.length > 0 && (
              <td colSpan={columns.length - firstSource - METRIC_SOURCES.length} />
            )}
          </tr>
        )}
        <tr className="ledger-head-row">
          {columns.map((column) => (
            <HeadCell
              key={column}
              column={column}
              ctx={ctx}
              sort={sort}
              onSort={onSort}
              periodWord={periodWord}
            />
          ))}
        </tr>
      </thead>

      <tbody onKeyDown={onKeyDown}>
        {board.isLoading ? (
          <SkeletonRows columns={columns} copy={copy} />
        ) : rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="px-2 py-14 text-center">
              <p className="font-ledger-serif text-[21px] italic">
                {s('emptyRow')} —{' '}
                <button
                  type="button"
                  onClick={board.clearFilters}
                  className={`${label} not-italic underline underline-offset-4`}
                >
                  {t('clearFilters')}
                </button>
              </p>
            </td>
          </tr>
        ) : (
          rows.map((character) => (
            <Row
              key={character.id}
              character={character}
              selected={character.id === selectedId}
              ctx={ctx}
              onSelect={onSelect}
            />
          ))
        )}
      </tbody>
    </table>
  );
};

// ---------------------------------------------------------------- head

const HeadCell: React.FC<{
  column: ColumnId;
  ctx: RowContext;
  sort: SortState;
  onSort: (key: SortKey) => void;
  periodWord: string;
}> = ({ column, ctx, sort, onSort, periodWord }) => {
  const { s, unit } = ctx.copy;
  const stacked = ctx.mode === 'stacked';

  if (column === 'portrait') {
    return (
      <th scope="col" className="px-0 pb-2">
        <span className="sr-only">{s('portrait')}</span>
      </th>
    );
  }

  let text = '';
  let sub: React.ReactNode = null;
  let sortKey: SortKey | null = null;
  let align: 'left' | 'right' = 'right';
  let title: string | undefined;

  if (isSource(column)) {
    text = METRIC_SOURCE_LABELS[column];
    sub = ctx.figures === 'raw' ? unit(column) : s('unitScore');
    sortKey = column;
  } else {
    switch (column) {
      case 'rank':
        text = '#';
        sortKey = 'rank';
        title = s('colRankName');
        break;
      case 'lw':
        text = s('colLw');
        sub = ctx.previousDayShort;
        sortKey = 'lw';
        title = s('colLwName');
        break;
      case 'character':
        text = s('colCharacter');
        sortKey = 'name';
        align = 'left';
        if (stacked) sub = <FigureSlotLabels className="mt-1.5 w-full" />;
        break;
      case 'type':
        text = s('colType');
        sortKey = 'type';
        align = 'left';
        break;
      case 'sources':
        text = s('colSources');
        sub = <FigureSlotLabels className="mt-1 w-full" />;
        align = 'left';
        break;
      case 'coverage':
        text = s('colCoverage');
        sub = s('unitOf4');
        sortKey = 'coverage';
        align = 'left';
        title = s('colCoverageName');
        break;
      case 'readings':
        text = s('colReadings');
        sub = ctx.hasData ? `${ctx.domain[0]}–${ctx.domain[1]}` : null;
        align = 'left';
        break;
      case 'delta':
        text = s('colDelta');
        sub = s('unitPoints');
        sortKey = 'delta';
        title = s('colDeltaName');
        break;
      case 'score':
        text = s('colScore');
        sub = periodWord.toLowerCase();
        sortKey = 'score';
        break;
      default:
        break;
    }
  }

  const active = sortKey !== null && sort.key === sortKey;
  const arrow = active ? (sort.direction === 'asc' ? '↑' : '↓') : null;
  const ariaSort = sortKey
    ? active
      ? sort.direction === 'asc'
        ? 'ascending'
        : 'descending'
      : 'none'
    : undefined;

  const heading = (
    <span className={`${label} whitespace-nowrap ${active ? ink : muted} group-hover:text-ledger-ink-light dark:group-hover:text-ledger-ink-dark`}>
      {align === 'right' && arrow && <span aria-hidden="true">{arrow} </span>}
      {text}
      {align === 'left' && arrow && <span aria-hidden="true"> {arrow}</span>}
    </span>
  );

  const subLine =
    sub === null ? null : typeof sub === 'string' ? (
      <span className={`mt-[3px] whitespace-nowrap font-ledger-mono text-[10px] leading-none ${muted}`}>{sub}</span>
    ) : (
      sub
    );

  const alignment = align === 'right' ? 'items-end text-right' : 'items-start text-left';
  const padding = column === 'rank' ? 'pl-2 pr-3' : column === 'character' ? 'px-3' : 'px-2';

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      title={title}
      className={`${padding} pb-2 pt-2 align-bottom font-normal ${align === 'right' ? 'text-right' : 'text-left'}`}
    >
      {sortKey ? (
        <button
          type="button"
          onClick={() => onSort(sortKey as SortKey)}
          className={`group flex w-full flex-col ${alignment}`}
        >
          {heading}
          {subLine}
        </button>
      ) : (
        <span className={`flex w-full flex-col ${alignment}`}>
          {heading}
          {subLine}
        </span>
      )}
    </th>
  );
};

// ----------------------------------------------------------------- rows

interface RowProps {
  character: Character;
  selected: boolean;
  ctx: RowContext;
  onSelect: (id: string) => void;
}

const Row = memo<RowProps>(({ character, selected, ctx, onSelect }) => (
  <tr
    data-id={character.id}
    data-selected={selected ? 'true' : undefined}
    className="ledger-row"
    onClick={() => onSelect(character.id)}
  >
    {ctx.columns.map((column) => (
      <Cell key={column} column={column} character={character} selected={selected} ctx={ctx} />
    ))}
  </tr>
));
Row.displayName = 'LedgerRow';

const Cell: React.FC<{
  column: ColumnId;
  character: Character;
  selected: boolean;
  ctx: RowContext;
}> = ({ column, character, selected, ctx }) => {
  const { s, language } = ctx.copy;
  const stacked = ctx.mode === 'stacked';
  const movement = ctx.movement.byId.get(character.id);

  if (isSource(column)) return <SourceCell source={column} character={character} ctx={ctx} />;

  switch (column) {
    case 'rank':
      return (
        <td
          className={`${figure} pl-2 pr-3 text-right text-[13px] ${stacked ? 'pt-[9px] align-top' : ''} ${
            character.rank <= 3 ? 'font-semibold' : ''
          }`}
        >
          {character.rank}
        </td>
      );

    case 'lw':
      return (
        <td className={`${figure} px-2 text-right text-[12px] ${muted}`}>
          {movement?.status === 'ranked' ? (
            movement.previousRank
          ) : (
            <abbr
              title={
                movement?.status === 'returning'
                  ? s('lwReturningTitle', { date: ctx.previousDay })
                  : s('lwNewTitle')
              }
              className="text-[10px] tracking-[0.06em] no-underline"
            >
              {movement?.status === 'returning' ? s('lwReturning') : s('lwNew')}
            </abbr>
          )}
        </td>
      );

    case 'portrait':
      return (
        <td className={`py-[2px] pr-0 ${stacked ? 'pl-0 pt-[7px] align-top' : 'pl-1.5'}`}>
          <img
            src={characterImage(character.image_url, character.name)}
            alt=""
            width={28}
            height={42}
            loading="lazy"
            decoding="async"
            onError={(event) => handleImageError(event, character.name)}
            className="block h-[42px] w-[28px] bg-ledger-rule-light object-cover dark:bg-ledger-rule-dark"
          />
        </td>
      );

    case 'character':
      return (
        <th scope="row" className={`px-3 text-left font-normal ${stacked ? 'pb-2.5 pt-[7px] align-top' : 'py-[5px]'}`}>
          {/* The native name sits beside the name only when it fits whole:
              otherwise it wraps onto a second line that is clipped away,
              rather than being cut to one character. The padding keeps the
              focus ring inside the clip. */}
          <span
            className={`-m-1.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-4 overflow-hidden p-1.5 ${
              stacked ? 'h-[32px]' : 'h-[33px]'
            }`}
          >
            <button
              type="button"
              data-ledger-open={character.id}
              aria-expanded={selected}
              aria-controls={selected ? 'ledger-spec' : undefined}
              className={`ledger-row-button max-w-full shrink-0 truncate text-left font-ledger-serif font-medium leading-[1.2] tracking-[-0.005em] ${
                stacked ? 'text-[16px]' : 'text-[17px]'
              }`}
            >
              {character.name}
            </button>
            {character.name_jp && (
              <span
                lang={nativeLang(character)}
                className={`whitespace-nowrap font-ledger-jp text-[13px] font-medium ${muted}`}
              >
                {character.name_jp}
              </span>
            )}
          </span>
          <span
            className={`mt-[3px] block truncate font-ledger-mono text-[10px] uppercase leading-[1.3] tracking-[0.04em] ${muted}`}
          >
            {character.source}
          </span>
          {stacked && (
            <FigureSlots
              character={character}
              figures={ctx.figures}
              compactNumbers={ctx.compactNumbers}
              className="mt-2"
            />
          )}
        </th>
      );

    case 'type':
      return (
        <td className={`${figure} px-2 text-[11px] tracking-[0.04em] ${muted}`}>
          {TYPE_CODE[character.source_type]}
        </td>
      );

    case 'sources':
      return (
        <td className="px-2">
          <FigureSlots character={character} figures={ctx.figures} />
        </td>
      );

    case 'coverage':
      return (
        <td className="px-2">
          <Coverage measured={character.measured_sources} />
        </td>
      );

    case 'readings': {
      const series = readingSeries(character);
      const first = series[0];
      const last = series[series.length - 1];
      return (
        <td className={`px-2 ${ink}`}>
          <Sparkline series={series} domain={ctx.domain} range={ctx.range} markAt={ctx.malAt} />
          {first && last && (
            <span className="sr-only">
              {s('sparkSummary', {
                n: series.length,
                from: formatDay(first.date, language),
                to: formatDay(last.date, language),
                first: two(first.total),
                last: two(last.total),
              })}
            </span>
          )}
        </td>
      );
    }

    case 'delta':
      return (
        <td className={`${figure} px-2 text-right text-[13px] ${trendTone(character.trend)}`}>
          <Delta value={movement?.delta ?? null} character={character} ctx={ctx} />
        </td>
      );

    case 'score':
      return (
        <td
          className={`${figure} pl-2 pr-2 text-right text-[15px] font-semibold ${stacked ? 'pt-[8px] align-top' : ''}`}
        >
          {two(ctx.scoreFor(character))}
          {stacked && (
            <span className={`mt-1 block text-[11px] font-normal ${trendTone(character.trend)}`}>
              <Delta value={movement?.delta ?? null} character={character} ctx={ctx} />
            </span>
          )}
        </td>
      );

    default:
      return <td />;
  }
};

const Delta: React.FC<{ value: number | null; character: Character; ctx: RowContext }> = ({
  value,
  character,
  ctx,
}) =>
  value === null ? (
    <span title={ctx.copy.s('noPrevious')}>—</span>
  ) : (
    <>
      <TrendGlyph trend={character.trend} />
      {signed(value)}
    </>
  );

const SourceCell: React.FC<{ source: MetricSourceId; character: Character; ctx: RowContext }> = ({
  source,
  character,
  ctx,
}) => {
  const { s, unit } = ctx.copy;
  const score = character.scores[source];
  const count = character.counts?.[source] ?? null;

  if (score === null) {
    return (
      <td className="relative h-px px-2">
        <NotMeasured />
      </td>
    );
  }

  const isPeak = ctx.peaks[source]?.holder?.id === character.id;
  const value = ctx.figures === 'raw' ? (count === null ? '—' : formatCount(count)) : two(score);
  const detail = `${METRIC_SOURCE_LABELS[source]}: ${count === null ? '—' : `${formatCount(count)} ${unit(source)}`} · ${s('aScore')} ${two(score)}`;

  return (
    <td title={detail} className={`${figure} whitespace-nowrap px-2 text-right text-[13px]`}>
      {isPeak && <PeakTag source={source} />}
      {value}
    </td>
  );
};

// ------------------------------------------------------------- loading

const SkeletonRows: React.FC<{ columns: ColumnId[]; copy: LedgerCopy }> = ({ columns, copy }) => (
  <>
    <tr>
      <td colSpan={columns.length} className="px-2 py-4">
        <span className={label}>{copy.t('measuring')}</span>
        <span className={`ml-3 font-ledger-serif text-[14px] italic ${muted}`}>{copy.t('measuringHint')}</span>
      </td>
    </tr>
    {Array.from({ length: 12 }, (_, index) => (
      <tr key={index} aria-hidden="true" className="ledger-row pointer-events-none">
        {columns.map((column) => (
          <td key={column} className="px-2 py-[2px]">
            {column === 'portrait' ? (
              <div className="ledger-skeleton h-[42px] w-[28px]" />
            ) : column === 'character' ? (
              <>
                <div className="ledger-skeleton h-[11px]" style={{ width: `${48 + ((index * 37) % 40)}%` }} />
                <div className="ledger-skeleton mt-2 h-[7px] w-[30%]" />
              </>
            ) : (
              <div className="ledger-skeleton ml-auto h-[9px] w-[60%]" />
            )}
          </td>
        ))}
      </tr>
    ))}
  </>
);

export default IndexTable;
