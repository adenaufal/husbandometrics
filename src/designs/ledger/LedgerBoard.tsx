import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './ledger.css';
import { useBoard } from '../../lib/board-context';
import { useStylesheet } from '../../lib/useStylesheet';
import FilterBar from './FilterBar';
import IndexTable, { type TableMode } from './IndexTable';
import Masthead from './Masthead';
import Methodology from './Methodology';
import { Colophon, Notes } from './Notes';
import SpecSheet from './SpecSheet';
import TopBar from './TopBar';
import { useMediaQuery, useReducedMotion } from './hooks';
import type { Figures } from './marks';
import { DEFAULT_SORT, firstDirection, sortCharacters, type SortKey, type SortState } from './sort';
import { useLedgerCopy } from './strings';
import { ink, inkBorder, inverted, label, muted, paperBg } from './tokens';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&family=IBM+Plex+Mono:wght@400;500;600&family=Shippori+Mincho:wght@500;600&display=swap';

const HTML_LANG = { en: 'en', jp: 'ja', kr: 'ko', cn: 'zh-CN' } as const;

const TOP_BAR = 52;
const PANEL = 460;

/**
 * Ledger: the board set as a precision index - every figure the product
 * measures on the page at once, and the arithmetic behind each total one click
 * away. Typography and alignment carry it; colour only marks movement and the
 * highlighter.
 */
const LedgerBoard: React.FC = () => {
  useStylesheet(FONTS);
  const board = useBoard();
  const { t, language } = useLedgerCopy();
  const reducedMotion = useReducedMotion();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [figures, setFigures] = useState<Figures>('raw');
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const [methodOpen, setMethodOpen] = useState(false);
  const [filterHeight, setFilterHeight] = useState(52);

  const isMd = useMediaQuery('(min-width: 768px)');
  const isLg = useMediaQuery('(min-width: 1024px)');
  const isXl = useMediaQuery('(min-width: 1280px)');
  // With the spec sheet docked, the four source columns need this much room.
  const roomForSources = useMediaQuery('(min-width: 1396px)');

  const selected = useMemo(
    () => board.characters.find((character) => character.id === selectedId) ?? null,
    [board.characters, selectedId],
  );
  const docked = isXl && selected !== null;

  const mode: TableMode = docked
    ? roomForSources
      ? 'docked'
      : 'compact'
    : isXl
      ? 'full'
      : isLg
        ? 'wide'
        : isMd
          ? 'compact'
          : 'stacked';

  const rows = useMemo(
    () => sortCharacters(board.filtered, sort, board.movement, board.scoreFor),
    [board.filtered, sort, board.movement, board.scoreFor],
  );

  // ---------------------------------------------------------- selection

  const topSearch = useRef<HTMLInputElement>(null);
  const filterSearch = useRef<HTMLInputElement>(null);
  const focusPanel = useRef(true);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedId;

  const rowButton = (id: string) =>
    document.querySelector<HTMLElement>(`[data-ledger-open="${CSS.escape(id)}"]`);

  const close = useCallback((restoreFocus = true) => {
    const id = selectedRef.current;
    setSelectedId(null);
    // Focus goes back to the row that opened the sheet.
    if (id && restoreFocus) requestAnimationFrame(() => rowButton(id)?.focus());
  }, []);
  const closeSheet = useCallback(() => close(), [close]);

  const toggle = useCallback(
    (id: string) => {
      if (selectedRef.current === id) {
        close();
        return;
      }
      focusPanel.current = true;
      setSelectedId(id);
    },
    [close],
  );

  const step = useCallback((id: string) => {
    focusPanel.current = false;
    setSelectedId(id);
  }, []);

  const openFromPlot = useCallback(
    (id: string) => {
      focusPanel.current = true;
      setSelectedId(id);
      requestAnimationFrame(() =>
        document
          .querySelector(`tr[data-id="${CSS.escape(id)}"]`)
          ?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'auto' : 'smooth' }),
      );
    },
    [reducedMotion],
  );

  const onSort = useCallback((key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: firstDirection(key) },
    );
  }, []);

  // ------------------------------------------------------------ overlays

  const methodOpener = useRef<HTMLElement | null>(null);
  const openMethod = useCallback(() => {
    methodOpener.current = document.activeElement as HTMLElement | null;
    setMethodOpen(true);
  }, []);
  const closeMethod = useCallback(() => {
    setMethodOpen(false);
    requestAnimationFrame(() => methodOpener.current?.focus());
  }, []);

  // "/" focuses search from anywhere; Escape closes the top-most layer.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const target = event.target as HTMLElement | null;
        if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (methodOpen) return;
        const field = [topSearch.current, filterSearch.current].find(
          (input) => input && input.offsetParent !== null,
        );
        if (!field) return;
        event.preventDefault();
        if (selectedRef.current && !isXl) close(false);
        field.focus();
        field.select();
      } else if (event.key === 'Escape') {
        if (methodOpen) closeMethod();
        else if (selectedRef.current) close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [methodOpen, closeMethod, close, isXl]);

  const headTop = isMd ? TOP_BAR + filterHeight : TOP_BAR;

  return (
    <div
      lang={HTML_LANG[language]}
      className={`ledger-root min-h-screen ${paperBg} ${ink}`}
      style={{ '--ledger-head-top': `${headTop}px` } as React.CSSProperties}
    >
      <TopBar searchRef={topSearch} onOpenMethodology={openMethod} />

      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <Masthead selectedId={selectedId} onSelect={openFromPlot} onOpenMethodology={openMethod} />

        {board.isError ? (
          <section role="alert" className={`border-b-2 ${inkBorder} py-12`}>
            <h2 className="font-ledger-serif text-[30px] font-light italic leading-tight sm:text-[36px]">
              {t('apiDownTitle')}
            </h2>
            <p className={`mt-3 max-w-[60ch] font-ledger-serif text-[17px] leading-[1.55] ${muted}`}>
              {t('apiDownBody')}
            </p>
            <button
              type="button"
              onClick={board.refetch}
              disabled={board.isFetching}
              className={`mt-7 h-9 px-4 ${inverted} ${label} disabled:opacity-60`}
            >
              {board.isFetching ? t('retrying') : t('retry')}
            </button>
          </section>
        ) : (
          <div
            className={docked ? 'grid items-stretch gap-x-6' : undefined}
            style={docked ? { gridTemplateColumns: `minmax(0, 1fr) ${PANEL}px` } : undefined}
          >
            <div className="min-w-0">
              <FilterBar
                figures={figures}
                onFigures={setFigures}
                onHeight={setFilterHeight}
                searchRef={filterSearch}
              />
              <IndexTable
                rows={rows}
                mode={mode}
                figures={figures}
                compactNumbers={mode === 'stacked'}
                sort={sort}
                onSort={onSort}
                selectedId={selectedId}
                onSelect={toggle}
                onStep={step}
              />
              {!board.isLoading && <Notes />}
            </div>
            {docked && selected && (
              <div>
                <SpecSheet character={selected} docked onClose={closeSheet} focusOnOpen={focusPanel} />
              </div>
            )}
          </div>
        )}

        <Colophon />
      </main>

      {!docked && selected && (
        <SpecSheet character={selected} docked={false} onClose={closeSheet} focusOnOpen={focusPanel} />
      )}
      {methodOpen && <Methodology onClose={closeMethod} />}
    </div>
  );
};

export default LedgerBoard;
