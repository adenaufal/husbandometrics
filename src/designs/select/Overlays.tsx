import React, { useRef } from 'react';
import { X } from 'lucide-react';
import { METRIC_SOURCES, METRIC_SOURCE_LABELS } from '../../types';
import { useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { formatCount } from '../../lib/board';
import { METHODOLOGY, SOURCE_NOTES } from '../../lib/methodology';
import { useCopy, useModal } from './hooks';

// ---------------------------------------------------------------------------
// A full-height sheet for phones: the stage, and the filters.

interface SheetProps {
  label: string;
  onClose: () => void;
  /** Where focus lands when the sheet closes. */
  restore?: () => HTMLElement | null;
  children: React.ReactNode;
  className?: string;
}

export const Sheet: React.FC<SheetProps> = ({ label, onClose, restore, children, className = '' }) => {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModal(true, panelRef, onClose, { initial: closeRef, restore });

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      className={`sel-sheet ${className}`}
    >
      <button ref={closeRef} type="button" className="sel-sheet-close" onClick={onClose} aria-label={t('close')}>
        <X aria-hidden />
      </button>
      {children}
    </div>
  );
};

// ---------------------------------------------------------------------------

export const Methodology: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModal(true, panelRef, onClose, { initial: closeRef });
  const weights = board.metadata?.weights;

  return (
    <div
      className="sel-overlay"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sel-methodology-title"
        tabIndex={-1}
        className="sel-dialog"
      >
        <div className="sel-dialog-head">
          <h2 id="sel-methodology-title" className="sel-dialog-title">
            {t('methodology')}
          </h2>
          <button ref={closeRef} type="button" className="sel-icon-button" onClick={onClose} aria-label={t('close')}>
            <X aria-hidden />
          </button>
        </div>

        <div className="sel-dialog-body">
          <p className="sel-dialog-lead">{METHODOLOGY.intro}</p>

          <section>
            <h3 className="sel-caps text-sel-muted">{copy.methodologySources}</h3>
            <dl className="sel-method-sources">
              {METRIC_SOURCES.map((source) => (
                <div key={source} className="sel-method-source">
                  <dt>{METRIC_SOURCE_LABELS[source]}</dt>
                  <dd className="tabular-nums">
                    <span className="text-sel-muted">{copy.weight} </span>
                    {weights ? weights[source].toFixed(2) : '—'}
                  </dd>
                  <dd className="text-sel-muted">{copy.units[source]}</dd>
                  <dd className="sel-method-note">{SOURCE_NOTES[source]}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h3 className="sel-caps text-sel-muted">{copy.methodologyScoring}</h3>
            <p>{METHODOLOGY.scoring}</p>
            <p className="sel-formula tabular-nums">{copy.formula}</p>
          </section>

          <section>
            <h3 className="sel-caps text-sel-muted">{copy.methodologyPeaks}</h3>
            <table className="sel-table sel-table--peaks">
              <tbody>
                {METRIC_SOURCES.map((source) => {
                  const peak = board.peaks[source];
                  return (
                    <tr key={source}>
                      <th scope="row">{METRIC_SOURCE_LABELS[source]}</th>
                      {peak ? (
                        <>
                          <td>
                            {formatCount(peak.count)} <span className="text-sel-muted">{copy.units[source]}</span>
                          </td>
                          <td className="text-sel-muted">{copy.peakHeldBy(peak.holder?.name ?? null)}</td>
                        </>
                      ) : (
                        <td colSpan={2} className="text-sel-muted">
                          {t('notMeasured')}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section>
            <h3 className="sel-caps text-sel-muted">{copy.methodologyRoster}</h3>
            <p>{METHODOLOGY.roster}</p>
          </section>

          <section>
            <h3 className="sel-caps text-sel-muted">{copy.methodologyMovement}</h3>
            <p>{METHODOLOGY.movement}</p>
          </section>
        </div>
      </div>
    </div>
  );
};
