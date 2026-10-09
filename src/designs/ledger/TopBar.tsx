import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { LANGUAGE_LABELS, type SupportedLanguage } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';
import SearchField from './SearchField';
import { useLedgerCopy } from './strings';
import { ink, inkBorder, inverted, label, muted, ruleBorder, surfaceBg } from './tokens';

const LANGUAGES: SupportedLanguage[] = ['en', 'jp', 'kr', 'cn'];

interface TopBarProps {
  searchRef: React.Ref<HTMLInputElement>;
  onOpenMethodology: () => void;
}

const TopBar: React.FC<TopBarProps> = ({ searchRef, onOpenMethodology }) => {
  const { s, t, language, setLanguage } = useLedgerCopy();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className={`sticky top-0 z-40 h-[52px] border-b ${ruleBorder} ${surfaceBg}`}>
      <div className="mx-auto flex h-full max-w-[1440px] items-center gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        <div className="flex shrink-0 items-center gap-2">
          <span className="font-ledger-serif text-[18px] font-semibold leading-none tracking-[-0.01em] sm:text-[19px]">
            Husbandometrics
          </span>
          <span
            className={`border ${inkBorder} px-[5px] pb-[3px] pt-[4px] font-ledger-mono text-[9px] font-medium uppercase leading-none tracking-[0.14em]`}
          >
            {s('indexTag')}
          </span>
        </div>

        <SearchField id="ledger-search-top" ref={searchRef} className="hidden w-[240px] md:block lg:w-[300px]" />

        <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:gap-5">
          {/* Segmented on wide screens; a select below that, where four
              buttons would crowd the search field and wordmark. */}
          <div role="group" aria-label={t('language')} className="hidden lg:flex">
            {LANGUAGES.map((code) => (
              <button
                key={code}
                type="button"
                lang={code === 'jp' ? 'ja' : code === 'kr' ? 'ko' : code === 'cn' ? 'zh' : 'en'}
                aria-label={LANGUAGE_LABELS[code]}
                aria-pressed={language === code}
                onClick={() => setLanguage(code)}
                className={`h-[26px] min-w-[30px] px-1.5 font-ledger-mono text-[11px] font-medium uppercase tracking-[0.04em] ${
                  language === code ? inverted : `${ink} hover:underline`
                }`}
              >
                {code}
              </button>
            ))}
          </div>
          <label className="relative flex items-center lg:hidden">
            <span className="sr-only">{t('language')}</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as SupportedLanguage)}
              className={`h-8 appearance-none rounded-none border-b ${inkBorder} bg-transparent pl-1 pr-4 font-ledger-mono text-[11px] font-medium uppercase tracking-[0.04em] ${ink}`}
            >
              {LANGUAGES.map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>
            <span aria-hidden="true" className="pointer-events-none absolute right-0.5 font-ledger-mono text-[9px]">▾</span>
          </label>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={s('darkTheme')}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? t('lightMode') : t('darkMode')}
            className={`flex h-8 w-8 items-center justify-center ${muted} hover:text-ledger-ink-light dark:hover:text-ledger-ink-dark`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMethodology}
            className={`hidden h-8 md:block ${label} hover:underline hover:underline-offset-4`}
          >
            {t('methodology')}
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
