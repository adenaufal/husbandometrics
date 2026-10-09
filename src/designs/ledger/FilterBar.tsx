import React, { useEffect, useState } from 'react';
import { SourceType, TimePeriod } from '../../types';
import { useBoard } from '../../lib/board-context';
import SearchField from './SearchField';
import { useReportHeight } from './hooks';
import type { Figures } from './marks';
import { useLedgerCopy } from './strings';
import { figure, ink, inkBorder, inverted, label, muted, paperBg, ruleBorder } from './tokens';

interface Option<T> {
  value: T;
  label: string;
  title?: string;
  count?: number;
}

interface SegmentedProps<T> {
  name: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Plain words in a row; the chosen one is set in inverted ink. */
const Segmented = <T extends string>({ name, options, value, onChange }: SegmentedProps<T>) => (
  <div role="group" aria-label={name} className="flex items-center gap-1.5">
    <span aria-hidden="true" className={`${label} ${muted}`}>
      {name}
    </span>
    <div className="flex">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            title={option.title}
            aria-label={option.title}
            onClick={() => onChange(option.value)}
            className={`h-[26px] whitespace-nowrap px-1.5 font-ledger-mono text-[11px] font-medium uppercase tracking-[0.04em] ${
              active ? inverted : `${ink} hover:underline hover:underline-offset-4`
            }`}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={`ml-1.5 font-normal tabular-nums ${active ? 'opacity-70' : muted}`}>
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);

/** Two bounds typed as figures; the board only changes on a valid value. */
const ScoreRange: React.FC = () => {
  const board = useBoard();
  const { s, t } = useLedgerCopy();
  const [low, setLow] = useState(String(board.minScore));
  const [high, setHigh] = useState(String(board.maxScore));

  useEffect(() => setLow(String(board.minScore)), [board.minScore]);
  useEffect(() => setHigh(String(board.maxScore)), [board.maxScore]);

  const commit = (nextLow: string, nextHigh: string) => {
    const min = Number(nextLow);
    const max = Number(nextHigh);
    if (nextLow === '' || nextHigh === '' || !Number.isFinite(min) || !Number.isFinite(max)) return;
    if (min < 0 || max > 100 || min > max) return;
    board.setScoreRange(min, max);
  };

  const field = `ledger-input h-[26px] w-[44px] rounded-none border-0 border-b ${inkBorder} bg-transparent text-center ${figure} text-[12px] ${ink}`;

  return (
    <div role="group" aria-label={t('scoreRange')} className="flex items-center gap-2">
      <span aria-hidden="true" className={`${label} ${muted}`}>
        {t('scoreRange')}
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step={1}
        value={low}
        aria-label={s('scoreFrom')}
        onChange={(event) => {
          setLow(event.target.value);
          commit(event.target.value, high);
        }}
        onBlur={() => setLow(String(board.minScore))}
        className={field}
      />
      <span aria-hidden="true" className={muted}>
        –
      </span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={100}
        step={1}
        value={high}
        aria-label={s('scoreTo')}
        onChange={(event) => {
          setHigh(event.target.value);
          commit(low, event.target.value);
        }}
        onBlur={() => setHigh(String(board.maxScore))}
        className={field}
      />
    </div>
  );
};

interface FilterBarProps {
  figures: Figures;
  onFigures: (figures: Figures) => void;
  onHeight: (height: number) => void;
  searchRef: React.Ref<HTMLInputElement>;
}

const FilterBar: React.FC<FilterBarProps> = ({ figures, onFigures, onHeight, searchRef }) => {
  const board = useBoard();
  const { s, t } = useLedgerCopy();
  const measure = useReportHeight<HTMLDivElement>(onHeight);

  // Counts are unknown until the board is read - not zero - so they wait.
  const count = (type: SourceType) => (board.characters.length > 0 ? board.counts[type] : undefined);
  const types: Option<SourceType>[] = [
    { value: SourceType.ALL, label: t('allTypes'), count: count(SourceType.ALL) },
    { value: SourceType.ANIME, label: s('anime'), count: count(SourceType.ANIME) },
    { value: SourceType.MANGA, label: s('manga'), count: count(SourceType.MANGA) },
    { value: SourceType.GAME, label: s('game'), count: count(SourceType.GAME) },
  ];

  const periods: Option<TimePeriod>[] = [
    { value: TimePeriod.WEEK, label: 'W', title: s('periodW') },
    { value: TimePeriod.MONTH, label: 'M', title: s('periodM') },
    { value: TimePeriod.YEAR, label: 'Y', title: s('periodY') },
  ];

  const figureOptions: Option<Figures>[] = [
    { value: 'raw', label: s('raw') },
    { value: 'scores', label: s('scores') },
  ];

  return (
    <div
      ref={measure}
      className={`relative z-20 border-b ${ruleBorder} ${paperBg} md:sticky md:top-[52px]`}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
        <SearchField id="ledger-search-filters" ref={searchRef} className="w-full md:hidden" />
        <Segmented name={s('type')} options={types} value={board.filterType} onChange={board.setFilterType} />
        <Segmented name={t('period')} options={periods} value={board.timePeriod} onChange={board.setTimePeriod} />
        <ScoreRange />
        <Segmented name={s('figures')} options={figureOptions} value={figures} onChange={onFigures} />

        <div className="flex items-center gap-4 sm:ml-auto">
          {board.characters.length > 0 && (
            <span className={`${figure} text-[11px] ${muted}`} aria-live="polite">
              {s('shown', { shown: board.filtered.length, total: board.characters.length })}
            </span>
          )}
          {board.hasFilters && (
            <button
              type="button"
              onClick={board.clearFilters}
              className={`${label} underline underline-offset-4`}
            >
              {t('clearFilters')}
            </button>
          )}
          <button
            type="button"
            onClick={board.exportCsv}
            disabled={board.filtered.length === 0}
            className={`${label} hover:underline hover:underline-offset-4 disabled:opacity-40`}
          >
            {t('exportCsv')} ↓
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
