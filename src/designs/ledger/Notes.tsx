import React from 'react';
import { METRIC_SOURCES, METRIC_SOURCE_LABELS } from '../../types';
import { useBoard } from '../../lib/board-context';
import { formatLongDate, formatShortDate, formatTime, labelDate } from './format';
import { useLedgerCopy } from './strings';
import { figure, ink, inkBorder, label, muted, ruleBorder } from './tokens';

/** Numbered notes under the table: every symbol the table uses, defined. */
export const Notes: React.FC = () => {
  const board = useBoard();
  const { s, language } = useLedgerCopy();
  const day = (value: string | null) => (value ? formatShortDate(labelDate(value), language) : '—');
  const mal = board.readings.lateStarts.find((entry) => entry.source === 'mal');
  const gap = language === 'jp' || language === 'cn' ? '' : ' ';

  const items = [
    { mark: s('nm'), text: s('noteNm') },
    { mark: s('peak').toUpperCase(), text: s('notePeak') },
    { mark: s('colLw'), text: s('noteLw', { date: day(board.movement.previousLabel) }) },
    { mark: s('colDelta'), text: s('noteDelta') },
    {
      mark: s('colReadings'),
      text:
        s('noteReadings', {
          start: day(board.readings.boardStart),
          min: board.domain[0],
          max: board.domain[1],
        }) + (mal ? gap + s('noteReadingsMal', { mal: day(mal.label) }) : ''),
    },
  ];

  return (
    <section aria-labelledby="ledger-notes-title" className="pt-7">
      <h2 id="ledger-notes-title" className={`${label} ${muted}`}>
        {s('notes')}
      </h2>
      <ol className="mt-3 grid gap-x-12 gap-y-3 lg:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.mark} className="flex gap-3">
            <span className={`${figure} w-3 shrink-0 pt-[3px] text-[10px] ${muted}`}>{index + 1}</span>
            <p className="max-w-[68ch] font-ledger-serif text-[14px] leading-[1.5]">
              <span className={`${figure} text-[11px] font-medium ${ink}`}>{item.mark}</span>
              <span className={muted}> — {item.text}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
};

/** What the board is made from, set as a colophon. */
export const Colophon: React.FC = () => {
  const board = useBoard();
  const { s, unit, language } = useLedgerCopy();
  const updated = board.metadata?.updated_at ? new Date(board.metadata.updated_at) : null;
  const weights = board.metadata?.weights;
  const file = import.meta.env.VITE_RANKINGS_URL ?? '/rankings.json';

  const list = (rows: Array<[string, string]>) => (
    <dl className="mt-3">
      {rows.map(([term, value]) => (
        <div key={term} className={`flex items-baseline justify-between gap-4 border-b ${ruleBorder} py-1.5`}>
          <dt className="font-ledger-serif text-[14.5px]">{term}</dt>
          <dd className={`${figure} text-[11.5px] ${muted}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <footer className={`mt-14 border-t-2 ${inkBorder} pb-28 pt-5`}>
      <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h2 className={label}>{s('colophon')}</h2>
          <p className="mt-3 font-ledger-serif text-[17px] leading-snug">
            Husbandometrics
            <br />
            <span className="font-light italic">{s('title')}</span>
          </p>
        </div>
        <div>
          <h3 className={label}>{s('cSources')}</h3>
          {list(METRIC_SOURCES.map((source) => [METRIC_SOURCE_LABELS[source], unit(source)]))}
        </div>
        {weights && (
          <div>
            <h3 className={label}>{s('cWeights')}</h3>
            {list(
              METRIC_SOURCES.map((source) => [METRIC_SOURCE_LABELS[source], (weights[source] ?? 0).toFixed(2)]),
            )}
          </div>
        )}
        <div>
          <h3 className={label}>{s('cData')}</h3>
          <p className={`mt-3 ${figure} text-[11.5px] leading-[1.6]`}>
            {file}
            {updated && (
              <>
                <br />
                <span className={muted}>
                  {s('cRead', { date: formatLongDate(updated, language), time: formatTime(updated) })}
                </span>
              </>
            )}
          </p>
          <h3 className={`mt-6 ${label}`}>{s('cType')}</h3>
          <p className="mt-3 font-ledger-serif text-[14.5px] leading-[1.6]">
            Newsreader
            <br />
            <span className="font-ledger-mono text-[12px]">IBM Plex Mono</span>
            <br />
            <span className="font-ledger-jp text-[13.5px]">Shippori Mincho</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
