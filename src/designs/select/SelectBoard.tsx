import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useStylesheet } from '../../lib/useStylesheet';
import { useTranslation } from '../../lib/i18n';
import { useBoard } from '../../lib/board-context';
import { useCopy, useMediaQuery } from './hooks';
import Roster, { RosterPlaceholder } from './Roster';
import Stage, { StageStatus } from './Stage';
import { DesktopBar, Footer, InlineError, Intro, MobileBar, NoMatch } from './Chrome';
import { FilterActions, LanguageSegments, PeriodSwitch, ScoreRange, TypeChips } from './Controls';
import { Methodology, Sheet } from './Overlays';
import './select.css';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Mona+Sans:wdth,wght@75..125,200..900&family=Dela+Gothic+One&display=swap';

const tileElement = (id: string | null) => (id ? document.getElementById(`sel-tile-${id}`) : null);

/**
 * Select: the board as a character-select screen. The roster is a wall of
 * portraits; whoever the cursor is on fills the stage with their rank, name and
 * the arithmetic behind their score. Clicking or Enter locks a selection (P1);
 * the stage returns to it whenever the cursor leaves the wall.
 */
const SelectBoard: React.FC = () => {
  useStylesheet(FONTS);
  const { t } = useTranslation();
  const copy = useCopy();
  const board = useBoard();
  const isDesktop = useMediaQuery('(min-width: 1024px)');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [stageSheetOpen, setStageSheetOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const visible = board.filtered;
  const indexById = useMemo(() => new Map(visible.map((character, index) => [character.id, index])), [visible]);
  const find = (id: string | null) => (id !== null && indexById.has(id) ? visible[indexById.get(id)!] : null);

  // The locked selection, or the first visible character until something is
  // chosen. A selection hidden by a filter comes back when the filter clears.
  const selected = find(selectedId) ?? visible[0] ?? null;
  const preview = isDesktop ? (find(hoverId) ?? find(focusId)) : null;
  const shown = preview ?? selected;
  const shownIndex = shown ? indexById.get(shown.id)! : -1;
  const previous = shownIndex > 0 ? visible[shownIndex - 1] : null;
  const next = shownIndex >= 0 && shownIndex < visible.length - 1 ? visible[shownIndex + 1] : null;
  const tabStopId = find(focusId)?.id ?? selected?.id ?? null;

  const status: StageStatus = board.isLoading
    ? 'loading'
    : board.isError && board.characters.length === 0
      ? 'error'
      : visible.length === 0
        ? 'empty'
        : 'ready';

  const desktopRef = useRef(isDesktop);
  desktopRef.current = isDesktop;

  const onHover = useCallback((id: string | null) => setHoverId(id), []);
  const onFocusTile = useCallback((id: string | null) => setFocusId(id), []);
  const onActivate = useCallback((id: string) => {
    setSelectedId(id);
    if (!desktopRef.current) setStageSheetOpen(true);
  }, []);
  const onEscape = useCallback(() => searchRef.current?.focus(), []);

  const onStep = useCallback((id: string) => {
    setSelectedId(id);
    tileElement(id)?.scrollIntoView({ block: 'nearest' });
  }, []);

  const focusWall = () => {
    const tile = tileElement(tabStopId);
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: 'nearest' });
  };

  const openMethodology = useCallback(() => setMethodologyOpen(true), []);

  const wall =
    status === 'loading' ? (
      <RosterPlaceholder />
    ) : status === 'error' ? (
      isDesktop ? null : <InlineError />
    ) : status === 'empty' ? (
      <NoMatch />
    ) : (
      <Roster
        characters={visible}
        boardSize={board.characters.length}
        scoreFor={board.scoreFor}
        selectedId={selected?.id ?? null}
        hoverId={isDesktop ? hoverId : null}
        tabStopId={tabStopId}
        onHover={onHover}
        onFocusTile={onFocusTile}
        onActivate={onActivate}
        onChoose={onActivate}
        onEscape={onEscape}
      />
    );

  if (isDesktop) {
    return (
      <div className="sel-root sel-layout font-sel-sans">
        <div className="sel-roster-col">
          <DesktopBar ref={searchRef} onArrowDown={focusWall} onOpenMethodology={openMethodology} />
          <main className="sel-main">
            <Intro />
            {wall}
          </main>
        </div>

        {/* After the wall in the DOM, so focus runs bar, wall, stage, footer;
            the grid places it on the left. */}
        <aside className="sel-stage-pane" aria-label={copy.stage}>
          <Stage
            variant="pane"
            status={status}
            character={shown}
            isSelected={shown !== null && shown.id === selected?.id}
            previous={previous}
            next={next}
            onStep={onStep}
          />
        </aside>

        <Footer onOpenMethodology={openMethodology} />

        {methodologyOpen && <Methodology onClose={() => setMethodologyOpen(false)} />}
      </div>
    );
  }

  return (
    <div className="sel-root font-sel-sans">
      <MobileBar ref={searchRef} onOpenFilters={() => setFiltersOpen(true)} onArrowDown={focusWall} />
      <main className="sel-main">
        <Intro />
        {wall}
      </main>
      <Footer onOpenMethodology={openMethodology} />

      {stageSheetOpen && selected && (
        <Sheet
          label={copy.stage}
          onClose={() => setStageSheetOpen(false)}
          restore={() => tileElement(selected.id)}
          className="sel-sheet--stage"
        >
          <Stage
            variant="sheet"
            status="ready"
            character={selected}
            isSelected
            previous={previous}
            next={next}
            onStep={onStep}
          />
        </Sheet>
      )}

      {filtersOpen && (
        <Sheet label={copy.filters} onClose={() => setFiltersOpen(false)} className="sel-sheet--filters">
          <div className="sel-sheet-body">
            <h2 className="sel-sheet-title">{copy.filters}</h2>
            <section className="sel-sheet-section">
              <h3 className="sel-caps text-sel-muted">{copy.typeGroup}</h3>
              <TypeChips wrap />
            </section>
            <section className="sel-sheet-section">
              <h3 className="sel-caps text-sel-muted">{t('period')}</h3>
              <PeriodSwitch />
            </section>
            <section className="sel-sheet-section">
              <ScoreRange />
            </section>
            <section className="sel-sheet-section">
              <h3 className="sel-caps text-sel-muted">{t('language')}</h3>
              <LanguageSegments />
            </section>
            <section className="sel-sheet-section">
              <FilterActions />
              <button
                type="button"
                className="sel-link mt-4 block"
                onClick={() => {
                  setFiltersOpen(false);
                  setMethodologyOpen(true);
                }}
              >
                {t('methodology')}
              </button>
            </section>
            <button type="button" className="sel-button sel-button--primary mt-8 w-full" onClick={() => setFiltersOpen(false)}>
              {copy.showResults(visible.length)}
            </button>
          </div>
        </Sheet>
      )}

      {methodologyOpen && <Methodology onClose={() => setMethodologyOpen(false)} />}
    </div>
  );
};

export default SelectBoard;
