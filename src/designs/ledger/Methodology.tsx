import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { METRIC_SOURCES, METRIC_SOURCE_LABELS } from '../../types';
import { useBoard } from '../../lib/board-context';
import { METHODOLOGY, SOURCE_NOTES } from '../../lib/methodology';
import { trapTab } from './hooks';
import { useLedgerCopy } from './strings';
import { figure, inkBorder, label, muted, ruleBorder, surfaceBg } from './tokens';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-12">
    <h3 className={`border-b ${inkBorder} pb-2 ${label}`}>{title}</h3>
    <div className="ledger-essay mt-4 font-ledger-serif text-[17px] leading-[1.6] sm:text-[18px]">{children}</div>
  </section>
);

/** The methodology, typeset as a short essay at a reading measure. */
const Methodology: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const board = useBoard();
  const { s, t, unit } = useLedgerCopy();
  const dialogRef = useRef<HTMLDivElement>(null);
  const weights = board.metadata?.weights;

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ledger-ink-light/30 dark:bg-ledger-paper-dark/75"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ledger-method-title"
        tabIndex={-1}
        onKeyDown={trapTab}
        className={`relative mx-auto min-h-full w-full max-w-[780px] border-t-4 ${inkBorder} ${surfaceBg} px-6 pb-28 pt-4 ledger-focus-target outline-none sm:my-[6vh] sm:min-h-0 sm:border-x sm:border-b sm:px-14`}
      >
        <div className="flex h-10 items-center justify-between">
          <span className={`${label} ${muted}`}>{t('methodology')}</span>
          <button
            type="button"
            onClick={onClose}
            className={`-mr-2 flex h-9 items-center gap-1.5 px-2 ${label} hover:underline hover:underline-offset-4`}
          >
            {t('close')}
            <X aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <h2
          id="ledger-method-title"
          className="mt-8 font-ledger-serif text-[42px] font-light italic leading-[1] tracking-[-0.025em] sm:text-[56px]"
        >
          {s('mTitle')}
        </h2>

        <div className="max-w-[65ch]">
          <div className="ledger-essay mt-8 font-ledger-serif text-[18px] leading-[1.6] sm:text-[19px]">
            <p className="ledger-dropcap">{METHODOLOGY.intro}</p>
          </div>

          <Section title={s('mSources')}>
            <dl>
              {METRIC_SOURCES.map((source) => (
                <div key={source} className={`border-b ${ruleBorder} py-3 first:pt-0`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <dt className="text-[18px] font-medium">{METRIC_SOURCE_LABELS[source]}</dt>
                    <span className={`${figure} text-[11.5px] ${muted}`}>
                      {s('mCounts').toLowerCase()} {unit(source)}
                      {weights && (
                        <>
                          {' · '}
                          {s('mWeight').toLowerCase()} {(weights[source] ?? 0).toFixed(2)}
                        </>
                      )}
                    </span>
                  </div>
                  <dd className={`mt-1 text-[16px] leading-[1.5] ${muted}`}>{SOURCE_NOTES[source]}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title={s('mScoring')}>
            <p>{METHODOLOGY.scoring}</p>
            <p className={`border-y ${ruleBorder} py-3 text-center ${figure} text-[13px] sm:text-[14px]`}>
              {s('formula')}
            </p>
          </Section>

          <Section title={s('mRoster')}>
            <p>{METHODOLOGY.roster}</p>
          </Section>

          <Section title={s('mMovement')}>
            <p>{METHODOLOGY.movement}</p>
          </Section>
        </div>
      </div>
    </div>
  );
};

export default Methodology;
