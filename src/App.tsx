import React, { Suspense, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LANGUAGE_LABELS, SupportedLanguage, TranslationProvider } from './lib/i18n';
import { BoardProvider } from './lib/board-context';
import { ThemeProvider } from './lib/theme';
import { DESIGNS, DesignId, isDesignId } from './designs/registry';
import DesignSwitcher from './designs/DesignSwitcher';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

const DESIGN_KEY = 'husbandometrics-design';

// The switcher is prototype tooling: always on in development, and in a build
// only when someone arrives with ?design= in the URL.
const showSwitcher =
  import.meta.env.DEV || new URLSearchParams(window.location.search).has('design');

const initialDesign = (): DesignId => {
  const fromUrl = new URLSearchParams(window.location.search).get('design');
  if (isDesignId(fromUrl)) return fromUrl;
  // A remembered choice only applies where the switcher is visible. Otherwise a
  // visitor who once opened ?design=ledger would be stuck on it with no way back.
  const stored = showSwitcher ? localStorage.getItem(DESIGN_KEY) : null;
  return isDesignId(stored) ? stored : 'classic';
};

const DesignRoot: React.FC = () => {
  const [design, setDesign] = useState<DesignId>(initialDesign);

  useEffect(() => {
    // Lets index.css set the page ground, colour scheme and focus ring per
    // design, so overscroll and scrollbars match whatever is on screen.
    document.documentElement.dataset.design = design;
    localStorage.setItem(DESIGN_KEY, design);
  }, [design]);

  const changeDesign = (id: DesignId) => {
    const url = new URL(window.location.href);
    url.searchParams.set('design', id);
    window.history.replaceState(null, '', url);
    window.scrollTo({ top: 0 });
    setDesign(id);
  };

  const { Component } = DESIGNS.find((entry) => entry.id === design) ?? DESIGNS[0];

  return (
    <>
      <Suspense fallback={null}>
        <Component />
      </Suspense>
      {showSwitcher && <DesignSwitcher current={design} onChange={changeDesign} />}
    </>
  );
};

const LANGUAGE_KEY = 'husbandometrics-lang';

// Read during the first render, not in an effect: StrictMode runs effects twice
// in development, and the save below used to overwrite the stored choice with
// 'en' before the second pass could read it back.
const initialLanguage = (): SupportedLanguage => {
  const stored = localStorage.getItem(LANGUAGE_KEY);
  return stored && stored in LANGUAGE_LABELS ? (stored as SupportedLanguage) : 'en';
};

const App: React.FC = () => {
  const [language, setLanguage] = useState<SupportedLanguage>(initialLanguage);

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, language);
  }, [language]);

  return (
    <QueryClientProvider client={queryClient}>
      <TranslationProvider language={language} onChangeLanguage={setLanguage}>
        <ThemeProvider>
          <BoardProvider>
            <DesignRoot />
          </BoardProvider>
        </ThemeProvider>
      </TranslationProvider>
    </QueryClientProvider>
  );
};

export default App;
