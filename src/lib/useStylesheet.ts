import { useEffect } from 'react';

/**
 * Loads a stylesheet once, on first use. Each design brings its own typefaces;
 * loading all of them up front would make every visitor download fonts for
 * designs they never see.
 */
export const useStylesheet = (href: string) => {
  useEffect(() => {
    if (document.querySelector(`link[data-stylesheet="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.dataset.stylesheet = href;
    document.head.appendChild(link);
  }, [href]);
};
