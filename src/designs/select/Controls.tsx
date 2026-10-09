import React, { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { Check, Download, Search, SlidersHorizontal, X } from 'lucide-react';
import { SourceType, TimePeriod } from '../../types';
import { LANGUAGE_LABELS, SupportedLanguage, useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { useCopy, useDismiss } from './hooks';

// ---------------------------------------------------------------------------
// Search

interface SearchProps {
  compact?: boolean;
  onArrowDown?: () => void;
}

export const SearchField = forwardRef<HTMLInputElement, SearchProps>(({ compact = false, onArrowDown }, ref) => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();

  return (
    <div className={`sel-search ${compact ? 'sel-search--compact' : ''}`}>
      <Search className="sel-search-icon" aria-hidden />
      <input
        ref={ref}
        type="search"
        value={board.searchQuery}
        onChange={(event) => board.setSearchQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && onArrowDown) {
            event.preventDefault();
            onArrowDown();
          }
        }}
        placeholder={compact ? copy.searchShort : copy.searchHint}
        aria-label={t('searchPlaceholder')}
        autoComplete="off"
        spellCheck={false}
        className="sel-search-input"
      />
      {board.searchQuery && (
        <button
          type="button"
          className="sel-search-clear"
          onClick={() => board.setSearchQuery('')}
          aria-label={copy.clearSearch}
        >
          <X aria-hidden />
        </button>
      )}
    </div>
  );
});
SearchField.displayName = 'SearchField';

// ---------------------------------------------------------------------------
// Type and period

const TYPE_ORDER = [SourceType.ALL, SourceType.ANIME, SourceType.MANGA, SourceType.GAME];

export const TypeChips: React.FC<{ wrap?: boolean }> = ({ wrap = false }) => {
  const copy = useCopy();
  const board = useBoard();

  return (
    <div role="group" aria-label={copy.typeGroup} className={`sel-chips ${wrap ? 'flex-wrap' : ''}`}>
      {TYPE_ORDER.map((type) => (
        <button
          key={type}
          type="button"
          aria-pressed={board.filterType === type}
          onClick={() => board.setFilterType(type)}
          className="sel-chip"
        >
          {copy.types[type]}
          {/* No board yet means no count, not a count of zero. */}
          {board.characters.length > 0 && (
            <span className="sel-chip-count tabular-nums">{board.counts[type]}</span>
          )}
        </button>
      ))}
    </div>
  );
};

const PERIOD_ORDER = [TimePeriod.WEEK, TimePeriod.MONTH, TimePeriod.YEAR];

export const PeriodSwitch: React.FC = () => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();

  return (
    <div role="group" aria-label={t('period')} className="sel-chips">
      {PERIOD_ORDER.map((period) => (
        <button
          key={period}
          type="button"
          aria-pressed={board.timePeriod === period}
          aria-label={copy.periods[period].long}
          title={copy.periods[period].long}
          onClick={() => board.setTimePeriod(period)}
          className="sel-chip sel-chip--square"
        >
          {copy.periods[period].short}
        </button>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Score range, export and reset: the controls that live behind "Filters".

const clampScore = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export const ScoreRange: React.FC = () => {
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  const [draft, setDraft] = useState({ min: String(board.minScore), max: String(board.maxScore) });

  useEffect(() => {
    setDraft({ min: String(board.minScore), max: String(board.maxScore) });
  }, [board.minScore, board.maxScore]);

  const commit = (next: { min: string; max: string }) => {
    const min = next.min.trim() === '' ? 0 : Number(next.min);
    const max = next.max.trim() === '' ? 100 : Number(next.max);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return;
    const low = clampScore(Math.min(min, max));
    const high = clampScore(Math.max(min, max));
    board.setScoreRange(low, high);
    setDraft({ min: String(low), max: String(high) });
  };

  const field = (key: 'min' | 'max', label: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      max={100}
      step={1}
      value={draft[key]}
      aria-label={label}
      onChange={(event) => {
        const next = { ...draft, [key]: event.target.value };
        setDraft(next);
        // Apply as you type only while the pair is already a valid range; the
        // blur commit clamps and orders anything else.
        const min = Number(next.min);
        const max = Number(next.max);
        const filled = next.min.trim() !== '' && next.max.trim() !== '';
        if (filled && Number.isFinite(min) && Number.isFinite(max) && min >= 0 && max <= 100 && min <= max) {
          board.setScoreRange(min, max);
        }
      }}
      onBlur={() => commit(draft)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit(draft);
      }}
      className="sel-number tabular-nums"
    />
  );

  return (
    <fieldset className="sel-range">
      <legend className="sel-caps text-sel-muted">{t('scoreRange')}</legend>
      <div className="mt-2 flex items-center gap-2">
        {field('min', copy.scoreFrom)}
        <span className="text-sel-muted" aria-hidden>
          —
        </span>
        {field('max', copy.scoreTo)}
      </div>
    </fieldset>
  );
};

export const FilterActions: React.FC = () => {
  const { t } = useTranslation();
  const board = useBoard();
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="sel-button"
        onClick={board.exportCsv}
        disabled={board.filtered.length === 0}
      >
        <Download className="h-3.5 w-3.5" aria-hidden />
        {t('exportCsv')}
      </button>
      {board.hasFilters && (
        <button type="button" className="sel-button sel-button--quiet" onClick={board.clearFilters}>
          {t('clearFilters')}
        </button>
      )}
    </div>
  );
};

/** Score range and export, behind one button so the bar stays a single row. */
export const FiltersPopover: React.FC = () => {
  const copy = useCopy();
  const board = useBoard();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const rangeActive = board.minScore !== 0 || board.maxScore !== 100;

  useDismiss(open, [buttonRef, panelRef], (reason) => {
    setOpen(false);
    if (reason === 'escape') buttonRef.current?.focus();
  });

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>('input, button')?.focus();
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="sel-chip sel-chip--tool sel-chip--filters"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={copy.filters}
        title={copy.filters}
        data-active={rangeActive || undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        <span className="sel-filters-label">{copy.filters}</span>
        {rangeActive && <span className="sel-dot" aria-hidden />}
      </button>
      {open && (
        <div ref={panelRef} id={panelId} role="dialog" aria-label={copy.filters} className="sel-popover right-0 w-[248px]">
          <ScoreRange />
          <div className="mt-4 border-t border-sel-line pt-4">
            <FilterActions />
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Language

const LANGUAGE_ORDER: SupportedLanguage[] = ['en', 'jp', 'kr', 'cn'];
const LANGUAGE_SHORT: Record<SupportedLanguage, string> = { en: 'EN', jp: '日本語', kr: '한국어', cn: '中文' };

export const LanguageMenu: React.FC = () => {
  const { t, language, setLanguage } = useTranslation();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useDismiss(open, [buttonRef, menuRef], (reason) => {
    setOpen(false);
    if (reason === 'escape') buttonRef.current?.focus();
  });

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open]);

  const choose = (next: SupportedLanguage) => {
    setLanguage(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onMenuKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    const move = (to: number) => {
      event.preventDefault();
      items[(to + items.length) % items.length]?.focus();
    };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Tab') setOpen(false);
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        className="sel-chip sel-chip--tool"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t('language')}: ${LANGUAGE_LABELS[language]}`}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span lang={language === 'en' ? 'en' : language === 'jp' ? 'ja' : language === 'kr' ? 'ko' : 'zh'}>
          {LANGUAGE_SHORT[language]}
        </span>
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={t('language')}
          className="sel-popover sel-menu right-0 w-[168px]"
          onKeyDown={onMenuKey}
        >
          {LANGUAGE_ORDER.map((option) => (
            <button
              key={option}
              type="button"
              role="menuitemradio"
              aria-checked={option === language}
              tabIndex={-1}
              onClick={() => choose(option)}
              className="sel-menu-item"
            >
              <span lang={option === 'en' ? 'en' : option === 'jp' ? 'ja' : option === 'kr' ? 'ko' : 'zh'}>
                {LANGUAGE_LABELS[option]}
              </span>
              {option === language && <Check className="h-3.5 w-3.5" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** The four languages as a plain segmented row, for the mobile filters sheet. */
export const LanguageSegments: React.FC = () => {
  const { t, language, setLanguage } = useTranslation();
  return (
    <div role="group" aria-label={t('language')} className="sel-chips flex-wrap">
      {LANGUAGE_ORDER.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === language}
          onClick={() => setLanguage(option)}
          className="sel-chip"
          lang={option === 'en' ? 'en' : option === 'jp' ? 'ja' : option === 'kr' ? 'ko' : 'zh'}
        >
          {LANGUAGE_LABELS[option]}
        </button>
      ))}
    </div>
  );
};
