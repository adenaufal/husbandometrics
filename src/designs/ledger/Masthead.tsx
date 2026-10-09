import React, { useMemo } from 'react';
import { METRIC_SOURCES, METRIC_SOURCE_LABELS, type MetricSourceId } from '../../types';
import { isoWeek } from '../../lib/board';
import { useBoard } from '../../lib/board-context';
import StripPlot from './StripPlot';
import { formatLongDate, formatTime } from './format';
import { SOURCE_CODE, useLedgerCopy } from './strings';
import { figure, inkBg, inkBorder, label, muted, ruleBorder } from './tokens';

interface MastheadProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenMethodology: () => void;
}

/**
 * Title, a lede built from live facts, the weights, and the distribution of
 * every total. Nothing here is copy that could go stale: each number is read
 * from the published board.
 */
const Masthead: React.FC<MastheadProps> = ({ selectedId, onSelect, onOpenMethodology }) => {
  const board = useBoard();
  const { s, language } = useLedgerCopy();
  const updated = board.metadata?.updated_at ? new Date(board.metadata.updated_at) : null;
  const week = updated ? isoWeek(updated) : null;
  const ready = !board.isLoading && !board.isError && board.characters.length > 0;

  const activeIds = useMemo(
    () => (board.hasFilters ? new Set(board.filtered.map((character) => character.id)) : null),
    [board.hasFilters, board.filtered],
  );

  return (
    <header className="pt-5 sm:pt-7">
      <div
        className={`flex items-baseline justify-between gap-4 border-b ${inkBorder} pb-2 ${label} ${muted}`}
      >
        <span>{week ? s('folioWeek', { week: week.week, year: week.year }) : ' '}</span>
        <span className="hidden sm:block">
          {METRIC_SOURCES.map((source) => METRIC_SOURCE_LABELS[source]).join('  ·  ')}
        </span>
      </div>

      <div className="grid gap-x-12 gap-y-9 pt-7 lg:grid-cols-12 lg:pt-8">
        <div className="lg:col-span-7">
          <h1 className="font-ledger-serif text-[46px] font-light italic leading-[0.95] tracking-[-0.025em] sm:text-[64px] xl:text-[80px]">
            {s('title')}
          </h1>

          {ready && updated ? (
            <p className="mt-5 max-w-[60ch] font-ledger-serif text-[17px] leading-[1.55] sm:mt-6 sm:text-[18px]">
              {s('lede', { count: board.characters.length })}{' '}
              {s('ledeRead', {
                date: formatLongDate(updated, language),
                time: formatTime(updated),
              })}{' '}
              <span className={muted}>{s('ledeNull')}</span>
            </p>
          ) : board.isLoading ? (
            <div className="mt-7 max-w-[60ch]" aria-hidden="true">
              <div className="ledger-skeleton h-[14px] w-[92%]" />
              <div className="ledger-skeleton mt-3 h-[14px] w-[78%]" />
              <div className="ledger-skeleton mt-3 h-[14px] w-[55%]" />
            </div>
          ) : null}

          <button
            type="button"
            onClick={onOpenMethodology}
            className={`mt-3 ${label} underline decoration-ledger-faint-light underline-offset-[5px] hover:decoration-current dark:decoration-ledger-faint-dark`}
          >
            {s('howMeasured')} →
          </button>

          {board.metadata?.weights && <Weights weights={board.metadata.weights} />}
        </div>

        {!board.isError && (
        <div className={`lg:col-span-5 lg:border-l lg:pl-12 ${ruleBorder}`}>
          {ready ? (
            <StripPlot
              characters={board.characters}
              scoreFor={board.scoreFor}
              activeIds={activeIds}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ) : board.isLoading ? (
            <div aria-hidden="true">
              <span className={label}>{s('distribution')}</span>
              <div className="mt-[72px] ledger-skeleton h-[22px] w-full" />
              <div className={`mt-4 border-t ${inkBorder}`} />
            </div>
          ) : null}
          {ready && (
            <p className={`mt-2 font-ledger-serif text-[13.5px] italic leading-snug ${muted}`}>
              {s('distributionNote')}
            </p>
          )}
        </div>
        )}
      </div>

      {/* A double rule closes the masthead, as on a newspaper front. */}
      <div className={`mt-8 border-t-2 ${inkBorder}`} />
      <div className={`mt-[3px] border-t ${inkBorder}`} />
    </header>
  );
};

/** The weights as one proportional bar, split by hairline gaps. */
const Weights: React.FC<{ weights: Record<MetricSourceId, number> }> = ({ weights }) => {
  const { s } = useLedgerCopy();
  const total = METRIC_SOURCES.reduce((sum, source) => sum + (weights[source] ?? 0), 0) || 1;

  return (
    <figure className="mt-7 max-w-[620px]">
      <figcaption className="flex flex-wrap items-baseline gap-x-2.5">
        <span className={label}>{s('weights')}</span>
        <span className={`font-ledger-serif text-[13.5px] italic ${muted}`}>{s('weightsNote')}</span>
      </figcaption>
      <div className="mt-3 flex gap-[3px]">
        {METRIC_SOURCES.map((source) => (
          <div key={source} className="min-w-0" style={{ flex: `${(weights[source] ?? 0) / total} 1 0` }}>
            <div className={`h-[6px] ${inkBg}`} />
            <div className={`mt-2 ${figure} text-[13px] leading-none`}>
              {(weights[source] ?? 0).toFixed(2)}
            </div>
            <div className={`mt-1.5 truncate ${label} text-[10px] ${muted}`}>
              <span className="hidden sm:inline">{METRIC_SOURCE_LABELS[source]}</span>
              <span className="sm:hidden" title={METRIC_SOURCE_LABELS[source]}>
                {SOURCE_CODE[source]}
              </span>
            </div>
          </div>
        ))}
      </div>
    </figure>
  );
};

export default Masthead;
