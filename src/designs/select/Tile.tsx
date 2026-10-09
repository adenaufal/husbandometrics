import React, { memo } from 'react';
import { Character } from '../../types';
import { characterImage, handleImageError } from '../../lib/images';
import { padRank } from './format';
import { SourcePips, TrendMark } from './Marks';

interface TileProps {
  character: Character;
  score: number;
  label: string;
  isSelected: boolean;
  isHovered: boolean;
  isTabStop: boolean;
  eager: boolean;
  onHover: (id: string) => void;
  onFocusTile: (id: string) => void;
  onActivate: (id: string) => void;
}

/**
 * One portrait on the wall. Nothing is printed over the art: the plate below
 * carries rank, name, score, provenance and trend.
 */
const Tile: React.FC<TileProps> = ({
  character,
  score,
  label,
  isSelected,
  isHovered,
  isTabStop,
  eager,
  onHover,
  onFocusTile,
  onActivate,
}) => {
  const { id, rank, name, image_url, measured_sources, trend } = character;

  return (
    <div
      role="option"
      id={`sel-tile-${id}`}
      aria-selected={isSelected}
      aria-label={label}
      tabIndex={isTabStop ? 0 : -1}
      data-id={id}
      data-hover={isHovered || undefined}
      className="sel-tile"
      // Move, not enter: after the keyboard takes over, the next nudge of the
      // mouse has to win the stage back even if it never left this tile.
      onPointerMove={(event) => {
        if (event.pointerType !== 'touch') onHover(id);
      }}
      onFocus={() => onFocusTile(id)}
      onClick={() => onActivate(id)}
    >
      <div className="sel-tile-art">
        <img
          src={characterImage(image_url, name)}
          alt=""
          width={230}
          height={345}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          data-monogram={image_url ? undefined : true}
          onError={(event) => {
            handleImageError(event, name);
            event.currentTarget.dataset.monogram = 'true';
          }}
          className="sel-tile-img"
        />
        {isSelected && (
          <span className="sel-p1" aria-hidden>
            P1
          </span>
        )}
      </div>

      {/* The plate: two rows of the wall's subgrid, so every name in a row
          shares one height and every figure line sits level with its
          neighbours. */}
      <div className="sel-plate-line sel-plate-who" aria-hidden>
        <span className="sel-plate-rank tabular-nums">{padRank(rank)}</span>
        <span className="sel-plate-name">{name}</span>
      </div>
      {/* Pips sit flush right so they hold one column down the wall; the
          trend mark rides with the figure it describes. */}
      <div className="sel-plate-line sel-plate-figures" aria-hidden>
        <span className="sel-plate-score tabular-nums">{score.toFixed(1)}</span>
        <TrendMark trend={trend} />
        <SourcePips measured={measured_sources} silent />
      </div>
    </div>
  );
};

export default memo(Tile);
