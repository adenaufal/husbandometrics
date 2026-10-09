import React, { useEffect, useMemo, useRef } from 'react';
import { X } from 'lucide-react';
import {
  Character,
  METRIC_SOURCES,
  METRIC_SOURCE_LABELS,
  SourceType,
  TimePeriod,
} from '../../types';
import { arithmeticFor, formatCount, readingSeries } from '../../lib/board';
import { useBoard } from '../../lib/board-context';
import { characterImage, handleImageError } from '../../lib/images';
import { METHODOLOGY } from '../../lib/methodology';
import HistoryChart, { type ChartMark } from './HistoryChart';
import { useMediaQuery, trapTab } from './hooks';
import { Coverage, TrendGlyph, trendTone } from './marks';
import { formatShortDate, labelDate, nativeLang, signed, two } from './format';
import { SOURCE_CODE, useLedgerCopy, type LedgerKey } from './strings';
import { figure, ink, inkBorder, label, muted, ruleBorder, surfaceBg } from './tokens';

const TYPE_KEY: Record<SourceType, LedgerKey | null> = {
  [SourceType.ALL]: null,
  [SourceType.ANIME]: 'anime',
  [SourceType.MANGA]: 'manga',
  [SourceType.GAME]: 'game',
};

interface SpecSheetProps {
  character: Character;
  /** A column beside the table on wide screens; otherwise an overlay. */
  docked: boolean;
  onClose: () => void;
  /** Set by the board when an open should take focus (not on ↑/↓ steps). */
  focusOnOpen: React.MutableRefObject<boolean>;
}

/**
 * One character, set like a spec sheet: who he is, then exactly how his total
 * is built from the four readings, then every reading he has had.
 */
const SpecSheet: React.FC<SpecSheetProps> = ({ character, docked, onClose, focusOnOpen }) => {
  const board = useBoard();
  const { s, t, language } = useLedgerCopy();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.scrollTop = 0;
    if (focusOnOpen.current) panel.focus({ preventScroll: true });
  }, [character.id, focusOnOpen]);

  // As an overlay the page behind should not scroll under the reader's thumb.
  useEffect(() => {
    if (docked) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [docked]);

  const series = useMemo(() => readingSeries(character), [character]);
  const movement = board.movement.byId.get(character.id);

  const marks = useMemo<ChartMark[]>(() => {
    if (series.length < 2) return [];
    const first = series[0].date.getTime();
    const last = series[series.length - 1].date.getTime();
    return board.readings.lateStarts
      .filter((entry) => character.scores[entry.source] !== null)
      .map((entry) => ({
        at: labelDate(entry.label).getTime(),
        label: s('firstRead', { source: METRIC_SOURCE_LABELS[entry.source] }),
      }))
      .filter((mark) => mark.at > first && mark.at <= last);
  }, [series, board.readings.lateStarts, character.scores, s]);

  const typeKey = TYPE_KEY[character.source_type];
  const previousDay = board.movement.previousLabel
    ? formatShortDate(labelDate(board.movement.previousLabel), language)
    : '';
  const lastWeek =
    movement?.status === 'ranked'
      ? s('lastWeekRank', { rank: movement.previousRank ?? '' })
      : movement?.status === 'returning'
        ? s('notOnBoard', { date: previousDay })
        : s('firstReading');

  const body = (
    <>
      <div
        className={`sticky top-0 z-10 flex h-11 items-center justify-between border-b ${ruleBorder} ${surfaceBg} px-5 sm:px-6`}
      >
        <span className={`${label} ${muted}`}>{s('spec')}</span>
        <button
          type="button"
          onClick={onClose}
          className={`-mr-2 flex h-9 items-center gap-1.5 px-2 ${label} hover:underline hover:underline-offset-4`}
        >
          {t('close')}
          <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="px-5 pb-28 sm:px-6">
        <div className="flex gap-5 pt-6">
          <div className="min-w-0 flex-1">
            <p className={`${figure} text-[13px] ${muted}`}>
              {s('no')} <span className={`font-semibold ${ink}`}>{character.rank}</span>
            </p>
            <h2
              id="ledger-spec-name"
              className="mt-2 font-ledger-serif text-[28px] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[32px]"
            >
              {character.name}
            </h2>
            {character.name_jp && (
              <p
                lang={nativeLang(character)}
                className={`mt-1.5 font-ledger-jp text-[16px] font-medium ${muted}`}
              >
                {character.name_jp}
              </p>
            )}
            <p
              className={`mt-3 font-ledger-mono text-[10.5px] uppercase leading-[1.45] tracking-[0.05em] ${muted}`}
            >
              {character.source}
              {typeKey && <> · {s(typeKey)}</>}
            </p>

            <dl className="mt-6 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-2.5">
              <dt className={`${label} ${muted}`}>{s('total')}</dt>
              <dd className={`${figure} text-[26px] font-semibold leading-none`}>
                {two(character.weighted_total)}
              </dd>
              {board.timePeriod !== TimePeriod.WEEK && (
                <>
                  <dt className={`${label} ${muted}`}>
                    {s('periodScore', {
                      period: board.timePeriod === TimePeriod.MONTH ? s('periodM') : s('periodY'),
                    })}
                  </dt>
                  <dd className={`${figure} text-[14px]`}>{two(board.scoreFor(character))}</dd>
                </>
              )}
              <dt className={`${label} ${muted}`}>{t('measuredBy')}</dt>
              <dd className="flex items-center gap-2.5">
                <Coverage measured={character.measured_sources} size={7} />
                <span className={`${figure} text-[12px]`}>
                  {character.measured_sources.length}
                  <span className={muted}>/{METRIC_SOURCES.length}</span>
                </span>
              </dd>
            </dl>
          </div>

          <img
            src={characterImage(character.image_url, character.name)}
            alt={character.name}
            onError={(event) => handleImageError(event, character.name)}
            className="h-[132px] w-[88px] shrink-0 bg-ledger-rule-light object-cover dark:bg-ledger-rule-dark sm:h-[180px] sm:w-[120px]"
          />
        </div>

        <ArithmeticTable character={character} />

        <section aria-labelledby="ledger-history-title" className="mt-10">
          <div className={`flex items-baseline justify-between gap-3 border-b ${inkBorder} pb-2`}>
            <h3 id="ledger-history-title" className={label}>
              {t('history')}
            </h3>
            {series.length > 0 && (
              <span className={`${figure} text-[10.5px] ${muted}`}>
                {s('historyRange', {
                  n: series.length,
                  from: formatShortDate(series[0].date, language),
                  to: formatShortDate(series[series.length - 1].date, language),
                })}
              </span>
            )}
          </div>
          <div className="mt-3">
            <HistoryChart series={series} marks={marks} />
          </div>
          <p className={`mt-2 font-ledger-serif text-[13px] italic leading-snug ${muted}`}>
            {s('historyNote')}
          </p>
          <p className={`mt-4 border-t ${ruleBorder} pt-3 ${figure} text-[12.5px]`}>
            {lastWeek}
            <span className={`mx-2 ${muted}`}>·</span>
            <span className={trendTone(character.trend)}>
              {movement?.delta === null || movement?.delta === undefined ? (
                s('noPrevious')
              ) : (
                <>
                  Δ <TrendGlyph trend={character.trend} />{signed(movement.delta)}
                </>
              )}
            </span>
          </p>
        </section>

        <section aria-labelledby="ledger-note-title" className="mt-10">
          <h3 id="ledger-note-title" className={`border-b ${inkBorder} pb-2 ${label}`}>
            {s('note')}
          </h3>
          <p className={`mt-3 font-ledger-serif text-[14.5px] leading-[1.55] ${muted}`}>
            {METHODOLOGY.movement}
          </p>
        </section>
      </div>
    </>
  );

  if (docked) {
    return (
      <aside
        ref={panelRef}
        id="ledger-spec"
        tabIndex={-1}
        aria-labelledby="ledger-spec-name"
        className={`sticky top-[52px] h-[calc(100dvh-52px)] overflow-y-auto overscroll-contain border-x ${ruleBorder} ${surfaceBg} ledger-focus-target outline-none`}
      >
        {body}
      </aside>
    );
  }

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-ledger-ink-light/30 dark:bg-ledger-paper-dark/75"
      />
      <aside
        ref={panelRef}
        id="ledger-spec"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ledger-spec-name"
        tabIndex={-1}
        onKeyDown={trapTab}
        className={`ledger-slide-in absolute inset-y-0 right-0 w-full max-w-[480px] overflow-y-auto overscroll-contain border-l ${inkBorder} ${surfaceBg} ledger-focus-target outline-none`}
      >
        {body}
      </aside>
    </div>
  );
};

/**
 * The centrepiece: the total, rebuilt in front of the reader. Each measured
 * source is its reading over its peak, scored on the log scale, times its share
 * of the weight. An unmeasured source is written out as excluded, and the
 * shares it leaves behind are shown renormalised.
 */
const ArithmeticTable: React.FC<{ character: Character }> = ({ character }) => {
  const board = useBoard();
  const { s, unit } = useLedgerCopy();
  const narrow = useMediaQuery('(max-width: 419px)');
  const weights = board.metadata?.weights;

  const arithmetic = useMemo(
    () => (weights ? arithmeticFor(character, weights, board.peaks) : null),
    [character, weights, board.peaks],
  );
  if (!arithmetic) return null;

  const { consistent } = arithmetic;
  const measured = arithmetic.terms.filter((term) => term.score !== null);
  const printedSum = measured.reduce(
    (sum, term) => sum + Number((term.contribution ?? 0).toFixed(2)),
    0,
  );
  const roundingGap = Math.abs(printedSum - Number(arithmetic.total.toFixed(2))) > 0.0049;
  const columns = consistent ? 6 : 5;
  const name = (source: (typeof METRIC_SOURCES)[number]) =>
    narrow ? SOURCE_CODE[source] : METRIC_SOURCE_LABELS[source];
  const head = `pb-2 pt-3 font-ledger-mono text-[10px] font-medium uppercase tracking-[0.05em] ${muted}`;
  const cell = 'whitespace-nowrap pl-2 text-right';

  return (
    <section aria-labelledby="ledger-arith-title" className="mt-10">
      <h3 id="ledger-arith-title" className={`border-b ${inkBorder} pb-2 ${label}`}>
        {s('theArithmetic')}
      </h3>

      <table className={`w-full border-collapse ${figure} text-[11.5px] sm:text-[12px]`}>
        <thead>
          <tr>
            <th scope="col" className={`${head} text-left`}>
              {s('aSource')}
            </th>
            <th scope="col" className={`${head} pl-2 text-right`}>
              {s('aReading')}
            </th>
            <th scope="col" className={`${head} pl-2 text-right`}>
              {s('aPeak')}
            </th>
            <th scope="col" className={`${head} pl-2 text-right`}>
              {s('aScore')}
            </th>
            <th scope="col" className={`${head} pl-2 text-right`}>
              {s('aShare')}
            </th>
            {consistent && (
              <th scope="col" className={`${head} pl-2 text-right`}>
                {s('aAdds')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {arithmetic.terms.map((term) => {
            if (term.score === null || term.share === null) {
              return (
                <tr key={term.source} className={`border-t ${ruleBorder}`}>
                  <th scope="row" className="py-2.5 pr-2 text-left font-medium">
                    {name(term.source)}
                  </th>
                  <td colSpan={columns - 1} className="relative py-2.5 pl-2">
                    <span aria-hidden="true" className="ledger-hatch absolute inset-y-[10px] left-2 right-0" />
                    <span className={`ledger-surface-patch relative inline-block px-1.5 py-[3px] leading-[14px] ${muted}`}>
                      {s('aExcluded')}
                    </span>
                  </td>
                </tr>
              );
            }

            const holder = term.peak?.holder ?? null;
            const holderText =
              holder?.id === character.id
                ? s('aHolderSelf')
                : holder
                  ? s('aHolder', { name: holder.name })
                  : s('aHolderUnknown');

            return (
              <React.Fragment key={term.source}>
                <tr className={`border-t ${ruleBorder}`}>
                  <th scope="row" rowSpan={2} className="pr-2 pt-2.5 text-left align-top font-medium">
                    {name(term.source)}
                  </th>
                  <td className={`${cell} pt-2.5`}>{term.count === null ? '—' : formatCount(term.count)}</td>
                  <td className={`${cell} pt-2.5`}>{term.peak ? formatCount(term.peak.count) : '—'}</td>
                  <td className={`${cell} pt-2.5`}>{two(term.score)}</td>
                  <td className={`${cell} pt-2.5`}>{term.share.toFixed(3)}</td>
                  {consistent && (
                    <td className={`${cell} pt-2.5`}>{two(term.contribution ?? 0)}</td>
                  )}
                </tr>
                <tr>
                  <td
                    colSpan={columns - 1}
                    className={`pb-2.5 pl-2 pt-1 font-ledger-mono text-[10.5px] leading-snug ${muted}`}
                  >
                    {unit(term.source)} · {holderText}
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr className={`border-t ${inkBorder}`}>
            <th scope="row" colSpan={columns - 1} className={`pt-3 text-left ${label}`}>
              {consistent ? s('total') : s('aPublished')}
            </th>
            <td className="whitespace-nowrap pl-2 pt-3 text-right">
              <span className={`border-b-[3px] border-double ${inkBorder} pb-[3px] text-[14px] font-semibold`}>
                {two(arithmetic.total)}
              </span>
            </td>
          </tr>
        </tfoot>
      </table>

      <p className={`mt-5 font-ledger-mono text-[10.5px] ${muted}`}>{s('formula')}</p>
      {measured.length < METRIC_SOURCES.length && (
        <p className="mt-2 font-ledger-serif text-[13.5px] leading-snug">
          {s('aRenormalised', {
            n: measured.length,
            list: measured
              .map(
                (term) =>
                  `${METRIC_SOURCE_LABELS[term.source]} ${term.weight.toFixed(2)} → ${(term.share ?? 0).toFixed(3)}`,
              )
              .join(', '),
          })}
        </p>
      )}
      {consistent && roundingGap && (
        <p className={`mt-2 font-ledger-serif text-[13px] italic leading-snug ${muted}`}>{s('aRounding')}</p>
      )}
      {!consistent && (
        <p className={`mt-2 font-ledger-serif text-[13px] italic leading-snug ${muted}`}>{s('aNoSum')}</p>
      )}
    </section>
  );
};

export default SpecSheet;
