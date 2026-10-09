import React, { useCallback, useMemo, useRef } from 'react';
import { Character, METRIC_SOURCES } from '../../types';
import { useTranslation } from '../../lib/i18n';
import { useCopy } from './hooks';
import { rankBands } from './format';
import Tile from './Tile';

interface RosterProps {
  characters: Character[];
  boardSize: number;
  scoreFor: (character: Character) => number;
  selectedId: string | null;
  hoverId: string | null;
  tabStopId: string | null;
  onHover: (id: string | null) => void;
  onFocusTile: (id: string | null) => void;
  /** A click or tap. */
  onActivate: (id: string) => void;
  /** Enter or Space on the focused tile. */
  onChoose: (id: string) => void;
  onEscape: () => void;
}

/** The tile in the next visual row up or down, nearest the current column. */
const verticalNeighbour = (tiles: HTMLElement[], index: number, direction: 1 | -1) => {
  const rects = tiles.map((tile) => tile.getBoundingClientRect());
  const current = rects[index];
  const centre = current.left + current.width / 2;
  const rowTops = rects
    .map((rect) => rect.top)
    .filter((top) => (direction > 0 ? top > current.top + 2 : top < current.top - 2));
  if (!rowTops.length) return null;
  const rowTop = direction > 0 ? Math.min(...rowTops) : Math.max(...rowTops);

  let best: HTMLElement | null = null;
  let distance = Infinity;
  rects.forEach((rect, candidate) => {
    if (Math.abs(rect.top - rowTop) > 2) return;
    const gap = Math.abs(rect.left + rect.width / 2 - centre);
    if (gap < distance) {
      distance = gap;
      best = tiles[candidate];
    }
  });
  return best;
};

const Roster: React.FC<RosterProps> = ({
  characters,
  boardSize,
  scoreFor,
  selectedId,
  hoverId,
  tabStopId,
  onHover,
  onFocusTile,
  onActivate,
  onChoose,
  onEscape,
}) => {
  const copy = useCopy();
  const listRef = useRef<HTMLDivElement>(null);
  const bands = useMemo(() => rankBands(characters, boardSize, copy), [characters, boardSize, copy]);

  const handleHover = useCallback((id: string) => onHover(id), [onHover]);
  const handleFocus = useCallback((id: string) => onFocusTile(id), [onFocusTile]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const list = listRef.current;
    if (!list) return;
    const tiles = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
    const index = tiles.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;

    let next: HTMLElement | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = tiles[index + 1] ?? null;
        break;
      case 'ArrowLeft':
        next = tiles[index - 1] ?? null;
        break;
      case 'ArrowDown':
        next = verticalNeighbour(tiles, index, 1);
        break;
      case 'ArrowUp':
        next = verticalNeighbour(tiles, index, -1);
        break;
      case 'Home':
        next = tiles[0];
        break;
      case 'End':
        next = tiles[tiles.length - 1];
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const id = tiles[index].dataset.id;
        if (id) onChoose(id);
        return;
      }
      case 'Escape':
        event.preventDefault();
        onEscape();
        return;
      default:
        return;
    }

    event.preventDefault();
    if (next) {
      // The most recent input owns the stage: a resting mouse pointer must not
      // keep it on the tile under it while the keys move the cursor.
      onHover(null);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  };

  let position = 0;

  return (
    <>
    <p id="sel-roster-help" className="sr-only">
      {copy.rosterHelp}
    </p>
    <div
      ref={listRef}
      role="listbox"
      aria-label={copy.roster}
      aria-describedby="sel-roster-help"
      className="sel-roster"
      data-hovering={hoverId ? true : undefined}
      onPointerLeave={() => onHover(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onFocusTile(null);
      }}
      onKeyDown={onKeyDown}
    >
      {bands.map((band) => (
        <div key={band.key} role="group" aria-labelledby={`sel-band-${band.key}`} className="sel-band">
          <div className="sel-band-head" aria-hidden>
            <span id={`sel-band-${band.key}`} className="sel-caps tabular-nums">
              {band.label}
            </span>
            <span className="sel-band-rule" />
          </div>
          <div className="sel-grid">
            {band.characters.map((character) => {
              const score = scoreFor(character);
              const eager = position++ < 21;
              return (
                <Tile
                  key={character.id}
                  character={character}
                  score={score}
                  label={copy.tileLabel({
                    rank: character.rank,
                    name: character.name,
                    franchise: character.source,
                    score: score.toFixed(1),
                    measured: character.measured_sources.length,
                    total: METRIC_SOURCES.length,
                    trend: character.trend,
                  })}
                  isSelected={character.id === selectedId}
                  isHovered={character.id === hoverId}
                  isTabStop={character.id === tabStopId}
                  eager={eager}
                  onHover={handleHover}
                  onFocusTile={handleFocus}
                  onActivate={onActivate}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
    </>
  );
};

/** Dark blocks in the shape of the wall while the board is read. */
export const RosterPlaceholder: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div className="sel-band" aria-busy="true" aria-label={t('measuring')}>
      <div className="sel-band-head" aria-hidden>
        <span className="sel-caps text-sel-muted">{t('measuring')}</span>
        <span className="sel-band-rule" />
      </div>
      <div className="sel-grid" aria-hidden>
        {Array.from({ length: 21 }, (_, index) => (
          <div key={index} className="sel-tile sel-tile--ghost">
            <div className="sel-tile-art" />
            <div className="sel-plate-line sel-plate-who">
              <span className="sel-ghost-bar w-3/4" />
            </div>
            <div className="sel-plate-line sel-plate-figures">
              <span className="sel-ghost-bar w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Roster;
