import React, { useState } from 'react';
import { Character } from '../../types';
import { characterImage, handleImageError } from '../../lib/images';
import { useDelaCoverage } from './hooks';
import { nameScript, verticalColumns } from './format';

const monogramOnError = (name: string) => (event: React.SyntheticEvent<HTMLImageElement>) => {
  handleImageError(event, name);
  event.currentTarget.dataset.monogram = 'true';
};

/**
 * The stage portrait at its native 230×345, never upscaled. Switching
 * characters fades the new portrait in over the previous one; nothing moves.
 */
export const Portrait: React.FC<{ character: Character }> = ({ character }) => {
  const [layers, setLayers] = useState<{ current: Character; previous: Character | null }>({
    current: character,
    previous: null,
  });
  if (layers.current.id !== character.id) {
    setLayers({ current: character, previous: layers.current });
  }

  const { current, previous } = layers;

  return (
    <div className="sel-portrait">
      {previous && (
        <img
          key={`under-${previous.id}`}
          src={characterImage(previous.image_url, previous.name)}
          alt=""
          aria-hidden
          width={230}
          height={345}
          data-monogram={previous.image_url ? undefined : true}
          onError={monogramOnError(previous.name)}
          className="sel-portrait-img"
        />
      )}
      <img
        key={current.id}
        src={characterImage(current.image_url, current.name)}
        alt=""
        width={230}
        height={345}
        decoding="async"
        data-monogram={current.image_url ? undefined : true}
        onError={monogramOnError(current.name)}
        onAnimationEnd={() => setLayers((state) => (state.previous ? { ...state, previous: null } : state))}
        className={`sel-portrait-img ${previous ? 'sel-fade-in' : ''}`}
      />
    </div>
  );
};

/**
 * The Japanese name set vertically beside the portrait: a graphic element, sized
 * so the whole name runs the height of the portrait. Names Dela Gothic cannot set
 * completely (Chinese, Korean) are set whole in the system face for their script.
 */
export const VerticalName: React.FC<{ name: string }> = ({ name }) => {
  const coverage = useDelaCoverage();
  const trimmed = name.trim();
  if (!trimmed) return <div className="sel-vname-slot" aria-hidden />;

  const script = nameScript(trimmed, coverage);
  const columns = verticalColumns(trimmed);
  const longest = Math.max(...columns.map((column) => [...column].length));

  return (
    <div className="sel-vname-slot">
      <p
        lang={script}
        className={`sel-vname ${script === 'ja' ? 'font-sel-jp' : 'sel-vname--system'}`}
        style={{ '--sel-n': longest, '--sel-cols': columns.length } as React.CSSProperties}
      >
        {columns.map((column, index) => (
          <span key={index}>{column}</span>
        ))}
      </p>
    </div>
  );
};
