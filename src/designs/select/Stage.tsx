import React, { useMemo } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, CornerDownLeft } from 'lucide-react';
import {
  Character,
  METRIC_SOURCES,
  METRIC_SOURCE_LABELS,
  SourceType,
  TimePeriod,
} from '../../types';
import { useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { arithmeticFor, formatCount, readingSeries } from '../../lib/board';
import { useCopy } from './hooks';
import { formatDay, formatDayShort, formatMonth, padRank, signed } from './format';
import { SourcePips, TrendMark } from './Marks';
import { Portrait, VerticalName } from './Portrait';
import Sparkline from './Sparkline';

export type StageStatus = 'loading' | 'error' | 'empty' | 'ready';

interface StageProps {
  variant: 'pane' | 'sheet';
  status: StageStatus;
  character: Character | null;
  /** True when the stage shows the locked selection rather than a preview. */
  isSelected: boolean;
  previous: Character | null;
  next: Character | null;
  onStep: (id: string) => void;
}

const Stage: React.FC<StageProps> = ({ variant, status, character, isSelected, previous, next, onStep }) => (
  <div className="sel-stage-body" data-variant={variant}>
    {status === 'ready' && character ? (
      <StageCharacter
        variant={variant}
        character={character}
        isSelected={isSelected}
        previous={previous}
        next={next}
        onStep={onStep}
      />
    ) : (
      <StageMessage status={status} />
    )}
  </div>
);

// ---------------------------------------------------------------------------

const longestWord = (name: string) => Math.max(...name.split(/\s+/).map((word) => word.length), 1);

const StageCharacter: React.FC<Omit<StageProps, 'status' | 'character'> & { character: Character }> = ({
  variant,
  character,
  isSelected,
  previous,
  next,
  onStep,
}) => {
  const { t, language } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  const series = useMemo(() => readingSeries(character), [character]);
  const movement = board.movement.byId.get(character.id);
  const score = board.scoreFor(character);
  const measuredCount = character.measured_sources.length;

  // Month and year scores are averages of the weekly readings in that period
  // (server/services/aggregator.ts), so say so and say how many there were.
  const latest = series[series.length - 1];
  const periodNote = useMemo(() => {
    if (board.timePeriod === TimePeriod.WEEK || !latest) return null;
    const prefix = board.timePeriod === TimePeriod.MONTH ? latest.label.slice(0, 7) : latest.label.slice(0, 4);
    const count = series.filter((point) => point.label.startsWith(prefix)).length;
    const period = board.timePeriod === TimePeriod.MONTH ? formatMonth(latest.label, language) : prefix;
    return copy.periodAverage(period, count);
  }, [board.timePeriod, latest, series, language, copy]);

  const priorReading = series.length > 1 ? series[series.length - 2] : null;
  const malStart = board.readings.lateStarts.find((start) => start.source === 'mal')?.label ?? null;

  return (
    <article className="sel-stage-article" aria-labelledby="sel-stage-name">
      <div className="sel-stage-top">
        <div className="sel-stage-meta">
          <span className="sel-caps text-sel-muted">{copy.no}</span>
          {/* On a phone the sheet only ever shows the selection, and its close
              button owns this corner. */}
          {variant === 'pane' && (
            <span className="sel-caps text-sel-muted">
              {isSelected ? (
                <>
                  <span className="sel-p1-inline" aria-hidden>
                    P1
                  </span>
                  {copy.selected}
                </>
              ) : (
                copy.preview
              )}
            </span>
          )}
        </div>

        <div className="sel-numeral-row" aria-hidden>
          <span className="sel-numeral tabular-nums">{padRank(character.rank)}</span>
          <span className="sel-of tabular-nums">{copy.ofBoard(board.characters.length)}</span>
        </div>

        <div className="sel-card">
          <div className="sel-card-portrait">
            <Portrait character={character} />
            {!character.image_url && <p className="sel-portrait-note">{copy.noPortrait}</p>}
          </div>
          <VerticalName name={character.name_jp} />

          <div className="sel-card-score">
            <p className="sel-caps text-sel-muted">{t('score')}</p>
            <p className="sel-score tabular-nums">{score.toFixed(2)}</p>
            {periodNote && <p className="mt-1 text-[11px] leading-snug text-sel-muted">{periodNote}</p>}
          </div>

          <div className="sel-card-sources">
            <SourcePips measured={character.measured_sources} size="stage" />
            <span className="text-[12px] text-sel-muted tabular-nums">
              {copy.sources(measuredCount, METRIC_SOURCES.length)}
            </span>
          </div>

          <div className="sel-card-move">
            {movement && (
              <>
                <p className="text-[13px] leading-tight text-sel-ink tabular-nums">
                  {movement.status === 'ranked' && movement.previousRank !== null
                    ? copy.lastWeek(movement.previousRank)
                    : movement.status === 'returning'
                      ? copy.returning
                      : copy.isNew}
                </p>
                {movement.delta !== null && priorReading && (
                  <p className="mt-1 flex items-center gap-1.5 text-[11.5px] leading-tight text-sel-muted tabular-nums">
                    <TrendMark trend={character.trend} />
                    <span className="text-sel-ink">{signed(movement.delta)}</span>
                    <span>{copy.sinceReading(formatDayShort(priorReading.label, language))}</span>
                  </p>
                )}
              </>
            )}
          </div>

          <div className="sel-card-spark">
            <Sparkline
              key={character.id}
              series={series}
              domain={board.domain}
              marker={character.scores.mal !== null ? malStart : null}
            />
          </div>
        </div>

        <h2
          id="sel-stage-name"
          className="sel-stage-name"
          style={{ '--sel-word': longestWord(character.name) } as React.CSSProperties}
        >
          <span className="sr-only">{copy.no} {character.rank} </span>
          {character.name}
        </h2>
        <p className="sel-stage-franchise">
          {character.source}
          <span className="mx-2 text-sel-faint" aria-hidden>
            ·
          </span>
          {copy.types[character.source_type]}
        </p>
      </div>

      <div className="sel-stage-bottom">
        <Breakdown character={character} />
        <StageNav variant={variant} previous={previous} next={next} onStep={onStep} />
      </div>
    </article>
  );
};

// ---------------------------------------------------------------------------

const Breakdown: React.FC<{ character: Character }> = ({ character }) => {
  const { t, language } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  const weights = board.metadata?.weights;
  const arithmetic = useMemo(
    () => (weights ? arithmeticFor(character, weights, board.peaks) : null),
    [character, weights, board.peaks],
  );
  const series = readingSeries(character);
  const latest = series[series.length - 1];
  const unmeasured = METRIC_SOURCES.filter((source) => character.scores[source] === null);
  const measured = METRIC_SOURCES.length - unmeasured.length;

  // A game character's AniList and MyAnimeList gaps are not failures: those
  // catalogues do not list games. Say which it is, in the row itself.
  const notCatalogued = (source: string) =>
    character.source_type === SourceType.GAME && (source === 'anilist' || source === 'mal');

  return (
    <section className="sel-breakdown" aria-labelledby="sel-breakdown-title">
      <h3 id="sel-breakdown-title" className="sr-only">
        {t('breakdown')}
        {latest ? ` · ${copy.readingOf(formatDay(latest.label, language))}` : ''}
      </h3>
      {latest && (
        <p className="sel-breakdown-date sel-caps tabular-nums" aria-hidden>
          {copy.readingOf(formatDay(latest.label, language))}
        </p>
      )}

      <table className="sel-table">
        <thead>
          <tr>
            <th scope="col">{copy.source}</th>
            <th scope="col">
              {copy.reading}
              {latest && (
                <span className="sel-table-date tabular-nums" aria-hidden>
                  {' '}
                  · {formatDay(latest.label, language)}
                </span>
              )}
            </th>
            <th scope="col" title={copy.weightHint}>
              {copy.weight}
            </th>
            <th scope="col">{copy.score}</th>
          </tr>
        </thead>
        <tbody>
          {METRIC_SOURCES.map((source) => {
            const term = arithmetic?.terms.find((entry) => entry.source === source);
            const score = character.scores[source];
            const count = character.counts?.[source] ?? null;
            return (
              <tr key={source} data-measured={score !== null || undefined}>
                <th scope="row">
                  <span className="sel-pip" data-on={score !== null || undefined} aria-hidden />
                  {METRIC_SOURCE_LABELS[source]}
                </th>
                {score === null ? (
                  <td
                    colSpan={3}
                    className="text-sel-muted"
                    title={notCatalogued(source) ? copy.notCatalogued : t('unmeasuredNote')}
                  >
                    {t('notMeasured')}
                    <span className="text-sel-faint" aria-hidden>
                      {' — '}
                    </span>
                    <span className="sr-only">: </span>
                    {notCatalogued(source) ? copy.notCataloguedShort : copy.excludedShort}
                  </td>
                ) : (
                  <>
                    <td>
                      {count !== null ? formatCount(count) : '—'}{' '}
                      <span className="text-sel-muted">{count === 1 ? copy.unitOne[source] : copy.units[source]}</span>
                    </td>
                    <td className="text-sel-muted">{term?.share != null ? `×${term.share.toFixed(2)}` : ''}</td>
                    <td
                      title={
                        term?.peak
                          ? copy.peak(formatCount(term.peak.count), term.peak.holder?.name ?? null)
                          : undefined
                      }
                    >
                      {score.toFixed(2)}
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            {arithmetic?.consistent ? (
              <>
                <td colSpan={3}>{copy.weightedMean(measured)}</td>
                <td>
                  <span className="text-sel-muted">= </span>
                  {character.weighted_total.toFixed(2)}
                </td>
              </>
            ) : (
              <>
                <td colSpan={3}>{copy.publishedTotal}</td>
                <td>{character.weighted_total.toFixed(2)}</td>
              </>
            )}
          </tr>
        </tfoot>
      </table>

    </section>
  );
};

// ---------------------------------------------------------------------------

const StageNav: React.FC<{
  variant: 'pane' | 'sheet';
  previous: Character | null;
  next: Character | null;
  onStep: (id: string) => void;
}> = ({ variant, previous, next, onStep }) => {
  const copy = useCopy();

  const step = (character: Character | null, direction: 'previous' | 'next') => (
    <button
      type="button"
      className={`sel-step sel-step--${direction}`}
      disabled={!character}
      title={character ? character.name : undefined}
      onClick={() => character && onStep(character.id)}
      aria-label={
        character
          ? `${direction === 'previous' ? copy.previous : copy.next}: ${copy.no} ${character.rank} ${character.name}`
          : direction === 'previous'
            ? copy.previous
            : copy.next
      }
    >
      {direction === 'previous' && <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />}
      {character && <span className="sel-step-rank tabular-nums">{`${copy.no} ${character.rank}`}</span>}
      {direction === 'next' && <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />}
    </button>
  );

  return (
    <nav className="sel-stage-nav" data-variant={variant} aria-label={`${copy.previous} / ${copy.next}`}>
      {step(previous, 'previous')}
      {step(next, 'next')}
      {variant === 'pane' && (
        <p className="sel-hints">
          <span className="sr-only">{copy.keysHelp}</span>
          <span className="sel-hint" aria-hidden>
            <kbd>
              <ArrowLeft />
            </kbd>
            <kbd>
              <ArrowRight />
            </kbd>
            <kbd>
              <ArrowUp />
            </kbd>
            <kbd>
              <ArrowDown />
            </kbd>
            {copy.keysMove}
          </span>
          <span className="sel-hint" aria-hidden>
            <kbd className="sel-kbd-wide">
              <CornerDownLeft />
            </kbd>
            {copy.keysSelect}
          </span>
        </p>
      )}
    </nav>
  );
};

// ---------------------------------------------------------------------------

const StageMessage: React.FC<{ status: StageStatus }> = ({ status }) => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();

  const content =
    status === 'loading'
      ? { title: t('measuring'), body: t('measuringHint'), action: null }
      : status === 'error'
        ? {
            title: t('apiDownTitle'),
            body: t('apiDownBody'),
            action: (
              <button type="button" className="sel-button" onClick={board.refetch} disabled={board.isFetching}>
                {board.isFetching ? t('retrying') : t('retry')}
              </button>
            ),
          }
        : // The roster beside it already offers Clear filters; one button is enough.
          { title: copy.stageEmptyTitle, body: copy.stageEmptyBody, action: null };

  return (
    <div
      className="sel-stage-article"
      role={status === 'error' ? 'alert' : 'status'}
      aria-busy={status === 'loading' || undefined}
    >
      <div className="sel-stage-top">
        <div className="sel-stage-meta">
          <span className="sel-caps text-sel-muted">{copy.no}</span>
        </div>
        <div className="sel-numeral-row" aria-hidden>
          <span className="sel-numeral sel-numeral--empty">—</span>
        </div>
        <div className="sel-card sel-card--empty">
          <div className="sel-card-portrait">
            <div className="sel-portrait sel-portrait--ghost" />
          </div>
          <div className="sel-message">
            <h2 className="sel-message-title">{content.title}</h2>
            <p className="sel-message-body">{content.body}</p>
            {content.action && <div className="mt-5">{content.action}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Stage;
