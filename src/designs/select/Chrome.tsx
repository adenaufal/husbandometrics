import React, { forwardRef } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { SourceType, TimePeriod } from '../../types';
import { useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { useCopy } from './hooks';
import { formatUpdated } from './format';
import { FiltersPopover, LanguageMenu, PeriodSwitch, SearchField, TypeChips } from './Controls';

export const Brand: React.FC = () => (
  <h1 className="sel-brand">
    <span className="sel-brand-mark" aria-hidden />
    Husbandometrics
  </h1>
);

interface DesktopBarProps {
  onArrowDown: () => void;
  onOpenMethodology: () => void;
}

/** One row on a wide roster column; it wraps to two when the column is narrow. */
export const DesktopBar = forwardRef<HTMLInputElement, DesktopBarProps>(({ onArrowDown, onOpenMethodology }, ref) => {
  const { t } = useTranslation();
  return (
    <header className="sel-topbar">
      <div className="sel-topbar-row">
        <Brand />
        <div className="sel-topbar-search">
          <SearchField ref={ref} onArrowDown={onArrowDown} />
        </div>
        <div className="sel-topbar-filters">
          <TypeChips />
          <PeriodSwitch />
          <FiltersPopover />
        </div>
        <div className="sel-topbar-tools">
          <LanguageMenu />
          <button
            type="button"
            className="sel-chip sel-chip--square"
            onClick={onOpenMethodology}
            aria-label={t('methodology')}
            title={t('methodology')}
          >
            ?
          </button>
        </div>
      </div>
    </header>
  );
});
DesktopBar.displayName = 'DesktopBar';

interface MobileBarProps {
  onOpenFilters: () => void;
  onArrowDown: () => void;
}

export const MobileBar = forwardRef<HTMLInputElement, MobileBarProps>(({ onOpenFilters, onArrowDown }, ref) => {
  const copy = useCopy();
  const board = useBoard();
  // Search has its own field; the dot only flags what the sheet hides.
  const active =
    board.filterType !== SourceType.ALL ||
    board.timePeriod !== TimePeriod.WEEK ||
    board.minScore !== 0 ||
    board.maxScore !== 100;
  return (
    <header className="sel-topbar sel-topbar--mobile">
      <Brand />
      <SearchField ref={ref} compact onArrowDown={onArrowDown} />
      <button
        type="button"
        className="sel-icon-button sel-icon-button--bordered"
        onClick={onOpenFilters}
        aria-haspopup="dialog"
        aria-label={copy.filters}
      >
        <SlidersHorizontal aria-hidden />
        {active && <span className="sel-dot sel-dot--corner" aria-hidden />}
      </button>
    </header>
  );
});
MobileBar.displayName = 'MobileBar';

/** The line above the wall: what the board is, and how much of it is showing. */
export const Intro: React.FC = () => {
  const copy = useCopy();
  const board = useBoard();
  if (!board.characters.length) return null;
  const filtered = board.filtered.length !== board.characters.length;
  return (
    <div className="sel-intro">
      <p>{copy.intro(board.characters.length)}</p>
      {filtered && <p className="text-sel-ink tabular-nums">{copy.shown(board.filtered.length, board.characters.length)}</p>}
    </div>
  );
};

export const Footer: React.FC<{ onOpenMethodology: () => void }> = ({ onOpenMethodology }) => {
  const { t, language } = useTranslation();
  const board = useBoard();
  const updated = board.metadata?.updated_at;
  const formatted = updated ? formatUpdated(updated, language) : null;
  return (
    <footer className="sel-footer">
      <p>{t('measuredFrom')}</p>
      <button type="button" className="sel-link" onClick={onOpenMethodology}>
        {t('methodology')}
      </button>
      {updated && formatted && (
        <p className="tabular-nums">
          {t('updated')} <time dateTime={updated}>{formatted}</time>
        </p>
      )}
    </footer>
  );
};

export const NoMatch: React.FC = () => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  return (
    <div className="sel-nomatch" role="status">
      <p className="sel-nomatch-title">{copy.noMatchTitle}</p>
      <p className="mt-2 max-w-[42ch] text-[13px] leading-relaxed text-sel-muted">{copy.noMatchBody}</p>
      <button type="button" className="sel-button mt-5" onClick={board.clearFilters}>
        {t('clearFilters')}
      </button>
    </div>
  );
};

export const InlineError: React.FC = () => {
  const { t } = useTranslation();
  const board = useBoard();
  return (
    <div className="sel-nomatch" role="alert">
      <p className="sel-nomatch-title">{t('apiDownTitle')}</p>
      <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed text-sel-muted">{t('apiDownBody')}</p>
      <button type="button" className="sel-button mt-5" onClick={board.refetch} disabled={board.isFetching}>
        {board.isFetching ? t('retrying') : t('retry')}
      </button>
    </div>
  );
};
