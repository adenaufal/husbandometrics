import { lazy } from 'react';

/**
 * The design directions under comparison. Each is a complete board over the
 * same data and filters (see lib/board-context), split into its own chunk so a
 * visitor only downloads the one they are looking at.
 *
 * Prototype scaffolding: once a direction is chosen, the others and this
 * registry go.
 */
export const DESIGNS = [
  {
    id: 'classic',
    label: 'Classic',
    summary: 'The board as shipped',
    Component: lazy(() => import('./classic/ClassicBoard')),
  },
  {
    id: 'magazine',
    label: 'Magazine',
    summary: 'A manga weekly’s ranking spread, on newsprint',
    Component: lazy(() => import('./magazine/MagazineBoard')),
  },
  {
    id: 'ledger',
    label: 'Ledger',
    summary: 'A precision index with every figure on the page',
    Component: lazy(() => import('./ledger/LedgerBoard')),
  },
  {
    id: 'select',
    label: 'Select',
    summary: 'A character-select screen, portraits first',
    Component: lazy(() => import('./select/SelectBoard')),
  },
] as const;

export type DesignId = (typeof DESIGNS)[number]['id'];

export const isDesignId = (value: string | null): value is DesignId =>
  DESIGNS.some((design) => design.id === value);
