/**
 * Class pairs for the ledger palette, so every surface states its light and
 * dark colour in one place. Tailwind reads these strings from this file like
 * any other source, so they must stay complete literals.
 */

export const ink = 'text-ledger-ink-light dark:text-ledger-ink-dark';
export const muted = 'text-ledger-muted-light dark:text-ledger-muted-dark';
export const faintText = 'text-ledger-faint-light dark:text-ledger-faint-dark';
export const upText = 'text-ledger-up-light dark:text-ledger-up-dark';
export const downText = 'text-ledger-down-light dark:text-ledger-down-dark';

export const paperBg = 'bg-ledger-paper-light dark:bg-ledger-paper-dark';
export const surfaceBg = 'bg-ledger-surface-light dark:bg-ledger-surface-dark';
export const inkBg = 'bg-ledger-ink-light dark:bg-ledger-ink-dark';

export const ruleBorder = 'border-ledger-rule-light dark:border-ledger-rule-dark';
export const inkBorder = 'border-ledger-ink-light dark:border-ledger-ink-dark';

/** Active controls are inverted ink: ink ground, paper type. */
export const inverted =
  'bg-ledger-ink-light text-ledger-paper-light dark:bg-ledger-ink-dark dark:text-ledger-paper-dark';

/** Column heads, kickers and control labels. */
export const label = 'font-ledger-mono text-[10.5px] font-medium uppercase tracking-[0.06em]';

/** Every figure. Plex Mono is monospaced already; tnum is stated anyway. */
export const figure = 'font-ledger-mono tabular-nums';
