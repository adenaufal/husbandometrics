import type { SupportedLanguage } from '../../lib/i18n';
import type { Character } from '../../types';
import type { SelectCopy } from './strings';

/** Ranks hold two digits on the wall and the stage: 07, 12, 102. */
export const padRank = (rank: number) => String(rank).padStart(2, '0');

/** A signed figure with a true minus sign, so +0.42 and −0.42 hold the same width. */
export const signed = (value: number, digits = 2) => {
  const fixed = Math.abs(value).toFixed(digits);
  if (Number(fixed) === 0) return `±${fixed}`;
  return `${value > 0 ? '+' : '−'}${fixed}`;
};

const LOCALE: Record<SupportedLanguage, string> = {
  en: 'en-GB',
  jp: 'ja-JP',
  kr: 'ko-KR',
  cn: 'zh-CN',
};

const formatters = new Map<string, Intl.DateTimeFormat>();
const formatter = (language: SupportedLanguage, options: Intl.DateTimeFormatOptions) => {
  const key = `${language}:${JSON.stringify(options)}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat(LOCALE[language], { timeZone: 'UTC', ...options });
    formatters.set(key, cached);
  }
  return cached;
};

/** Reading labels are UTC calendar days ("2026-10-05"), so they are formatted in UTC. */
const dayOf = (label: string) => new Date(`${label}T00:00:00Z`);

// English is set by hand: en-GB writes "Sept", en-US puts the month first, and
// three letters hold a column better than either.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const englishDay = (date: Date, withYear: boolean) =>
  `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}${withYear ? ` ${date.getUTCFullYear()}` : ''}`;

const day = (date: Date, language: SupportedLanguage, withYear: boolean) =>
  language === 'en'
    ? englishDay(date, withYear)
    : formatter(language, withYear ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }).format(date);

export const formatDay = (label: string, language: SupportedLanguage) => day(dayOf(label), language, true);

export const formatDayShort = (label: string, language: SupportedLanguage) => day(dayOf(label), language, false);

export const formatMonth = (label: string, language: SupportedLanguage) => {
  const date = dayOf(label);
  return language === 'en'
    ? `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
    : formatter(language, { month: 'short', year: 'numeric' }).format(date);
};

export const formatUpdated = (iso: string, language: SupportedLanguage) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const time = formatter(language, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
  return `${day(date, language, true)}, ${time} UTC`;
};

// ---------------------------------------------------------------------------
// Rank bands. Fixed cut-offs on the published rank, so a filter never moves a
// character into a different band; a band with nobody left in it is dropped.

export interface Band {
  key: string;
  label: string;
  characters: Character[];
}

const CUTS: Array<[number, number]> = [
  [1, 10],
  [11, 25],
  [26, 50],
  [51, Number.POSITIVE_INFINITY],
];

export const rankBands = (visible: Character[], boardSize: number, copy: SelectCopy): Band[] =>
  CUTS.filter(([from]) => from <= boardSize)
    .map(([from, to], index) => {
      const last = Math.min(to, boardSize);
      return {
        key: `${from}-${last}`,
        label: index === 0 ? copy.bandTop(last) : copy.bandRange(from, last),
        characters: visible.filter((character) => character.rank >= from && character.rank <= last),
      };
    })
    .filter((band) => band.characters.length > 0);

// ---------------------------------------------------------------------------
// The vertical name on the stage.

const SEPARATORS = /[・·=＝\s]/;

/**
 * Splits a long name into two columns at the separator nearest its middle, so a
 * name like ユリウス・カエサル・ツェペリ stays large instead of shrinking to fit
 * one column. Short names, and names with nowhere to break, stay whole.
 */
export const verticalColumns = (name: string): string[] => {
  const chars = [...name];
  if (chars.length < 10) return [name];
  const middle = chars.length / 2;
  let best = -1;
  chars.forEach((char, index) => {
    if (!SEPARATORS.test(char) || index === 0 || index === chars.length - 1) return;
    if (best === -1 || Math.abs(index + 1 - middle) < Math.abs(best + 1 - middle)) best = index;
  });
  if (best === -1) return [name];
  return [chars.slice(0, best + 1).join(''), chars.slice(best + 1).join('')];
};

const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]/;

/**
 * Dela Gothic One sets Japanese. Some names on the board are Chinese (Genshin,
 * Star Rail) or Korean, and a name drawn half in Dela and half in a fallback
 * face looks broken. Read the font's own unicode-range from the loaded faces
 * and only use it when it covers every character; otherwise set the whole name
 * in the system face for that language.
 */
const parseRanges = (unicodeRange: string): Array<[number, number]> =>
  unicodeRange
    .split(',')
    .map((part) => part.trim().replace(/^u\+/i, ''))
    .filter(Boolean)
    .map((part): [number, number] => {
      if (part.includes('?')) {
        return [parseInt(part.replace(/\?/g, '0'), 16), parseInt(part.replace(/\?/g, 'f'), 16)];
      }
      const [from, to] = part.split('-');
      return [parseInt(from, 16), parseInt(to ?? from, 16)];
    });

export const delaCoverage = (): Array<[number, number]> | null => {
  if (typeof document === 'undefined' || !document.fonts) return null;
  const ranges: Array<[number, number]> = [];
  document.fonts.forEach((face) => {
    if (face.family.replace(/["']/g, '') === 'Dela Gothic One') ranges.push(...parseRanges(face.unicodeRange));
  });
  return ranges.length ? ranges : null;
};

export type NameScript = 'ja' | 'zh-Hans' | 'ko';

export const nameScript = (name: string, coverage: Array<[number, number]> | null): NameScript => {
  if (HANGUL.test(name)) return 'ko';
  if (!coverage) return 'ja';
  const covered = [...name].every((char) => {
    const point = char.codePointAt(0) ?? 0;
    if (point < 0x3000) return true;
    return coverage.some(([from, to]) => point >= from && point <= to);
  });
  return covered ? 'ja' : 'zh-Hans';
};
