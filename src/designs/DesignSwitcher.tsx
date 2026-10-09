import React from 'react';
import { DESIGNS, DesignId } from './registry';

interface DesignSwitcherProps {
  current: DesignId;
  onChange: (id: DesignId) => void;
}

/**
 * Prototype tooling, not part of any design: it deliberately uses neutral
 * system chrome so it never reads as belonging to the board underneath.
 */
const DesignSwitcher: React.FC<DesignSwitcherProps> = ({ current, onChange }) => (
  <div
    role="group"
    aria-label="Design direction"
    className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-0.5 rounded-full bg-neutral-950/90 p-1 text-[12px] text-white shadow-lg ring-1 ring-white/10 backdrop-blur"
    style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
  >
    <span className="hidden sm:block pl-3 pr-2 text-neutral-400">Design</span>
    {DESIGNS.map((design) => (
      <button
        key={design.id}
        type="button"
        title={design.summary}
        aria-pressed={design.id === current}
        onClick={() => onChange(design.id)}
        className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
          design.id === current ? 'bg-white text-neutral-950' : 'text-neutral-300 hover:text-white'
        }`}
      >
        {design.label}
      </button>
    ))}
  </div>
);

export default DesignSwitcher;
