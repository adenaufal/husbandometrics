import React, { forwardRef } from 'react';
import { useBoard } from '../../lib/board-context';
import { useLedgerCopy } from './strings';
import { ink, muted, paperBg, ruleBorder } from './tokens';

interface SearchFieldProps {
  id: string;
  className?: string;
}

/**
 * The search box. It appears in the top bar on wide screens and above the
 * filters on phones; both are bound to the same query.
 */
const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(({ id, className = '' }, ref) => {
  const board = useBoard();
  const { s, t } = useLedgerCopy();

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {s('search')}
      </label>
      <input
        ref={ref}
        id={id}
        type="search"
        value={board.searchQuery}
        onChange={(event) => board.setSearchQuery(event.target.value)}
        onKeyDown={(event) => {
          // Escape empties the field first; the next Escape closes the panel.
          if (event.key === 'Escape' && board.searchQuery) {
            event.stopPropagation();
            event.nativeEvent.stopImmediatePropagation();
            board.setSearchQuery('');
          }
        }}
        placeholder={t('searchPlaceholder')}
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts="/"
        className={`ledger-input h-8 w-full rounded-none border ${ruleBorder} ${paperBg} pl-3 pr-9 font-ledger-mono text-[12.5px] ${ink} placeholder:text-ledger-muted-light focus:border-ledger-ink-light dark:placeholder:text-ledger-muted-dark dark:focus:border-ledger-ink-dark`}
      />
      {board.searchQuery ? (
        <button
          type="button"
          onClick={() => board.setSearchQuery('')}
          aria-label={s('searchClear')}
          className={`absolute right-1 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center font-ledger-mono text-[15px] leading-none ${muted} hover:text-ledger-ink-light dark:hover:text-ledger-ink-dark`}
        >
          ×
        </button>
      ) : (
        <kbd
          aria-hidden="true"
          title={s('slashHint')}
          className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border ${ruleBorder} px-[5px] font-ledger-mono text-[10px] leading-[16px] ${muted}`}
        >
          /
        </kbd>
      )}
    </div>
  );
});

SearchField.displayName = 'SearchField';

export default SearchField;
