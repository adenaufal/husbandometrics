import type { SupportedLanguage } from '../../lib/i18n';
import { Character, SourceType } from '../../types';

/**
 * Formatting for the Ledger board. Figures are printed, never rounded into a
 * different claim: two decimals for every score (Gojou 95.13 and Yeager 95.06
 * would both read 95.1 at one), a true minus sign, and dates in UTC because the
 * readings are taken in UTC.
 */

const LOCALES: Record<SupportedLanguage, string> = {
  en: 'en-GB',
  jp: 'ja-JP',
  kr: 'ko-KR',
  cn: 'zh-CN',
};

export const MINUS = '−';

/** "+0.40", "−16.43", and an unsigned "0.00" when nothing moved. */
export const signed = (value: number, digits = 2) => {
  const text = Math.abs(value).toFixed(digits);
  if (Number(text) === 0) return text;
  return `${value < 0 ? MINUS : '+'}${text}`;
};

export const two = (value: number) => value.toFixed(2);

/** Snapshot labels are calendar days in UTC: "2026-09-28". */
export const labelDate = (label: string) => new Date(`${label}T00:00:00Z`);

const formatters = new Map<string, Intl.DateTimeFormat>();
const formatter = (language: SupportedLanguage, options: Intl.DateTimeFormatOptions) => {
  const key = `${language}|${JSON.stringify(options)}`;
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.DateTimeFormat(LOCALES[language], { timeZone: 'UTC', ...options });
    formatters.set(key, cached);
  }
  return cached;
};

/**
 * English short dates are built from en-US parts in day-month order, so a
 * column reads "28 Sep" rather than en-GB's four-letter "Sept".
 */
const englishParts = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return { day: part('day'), month: part('month'), year: part('year') };
};

/** "5 Oct" / "10月5日". */
export const formatDay = (date: Date, language: SupportedLanguage) => {
  if (language === 'en') {
    const { day, month } = englishParts(date);
    return `${day} ${month}`;
  }
  return formatter(language, { day: 'numeric', month: 'short' }).format(date);
};

/** "5 Oct 2026". */
export const formatShortDate = (date: Date, language: SupportedLanguage) => {
  if (language === 'en') {
    const { day, month, year } = englishParts(date);
    return `${day} ${month} ${year}`;
  }
  return formatter(language, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

/** "Monday 5 October 2026" - built from parts so English drops the comma. */
export const formatLongDate = (date: Date, language: SupportedLanguage) => {
  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  };
  if (language !== 'en') return formatter(language, options).format(date);
  const parts = formatter(language, options).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('weekday')} ${part('day')} ${part('month')} ${part('year')}`;
};

/** "11:32", always 24-hour UTC. */
export const formatTime = (date: Date) =>
  formatter('en', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);

/** Three-letter type codes, kept identical across languages like ticker codes. */
export const TYPE_CODE: Record<SourceType, string> = {
  [SourceType.ALL]: '',
  [SourceType.ANIME]: 'ANI',
  [SourceType.MANGA]: 'MNG',
  [SourceType.GAME]: 'GAM',
};

/**
 * The `lang` of a character's native name. Kana means Japanese and Hangul
 * Korean; a kanji-only name is Japanese for anime and manga, but the game
 * roster's native names are Chinese (达达利亚, 魈).
 */
export const nativeLang = (character: Character) => {
  const name = character.name_jp ?? '';
  if (/[぀-ヿ]/.test(name)) return 'ja';
  if (/[가-힯]/.test(name)) return 'ko';
  return character.source_type === SourceType.GAME ? 'zh' : 'ja';
};
