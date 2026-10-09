import {
  useCallback,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';

export const useMediaQuery = (query: string) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
};

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');

/**
 * Width of an element, kept current. Returns a callback ref so it also works
 * for elements that mount later than the component that measures them.
 */
export const useElementWidth = <T extends HTMLElement>() => {
  const [node, setNode] = useState<T | null>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    if (!node) return undefined;
    setWidth(node.getBoundingClientRect().width);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width] as const;
};

/** Height of an element, reported to a callback whenever it changes. */
export const useReportHeight = <T extends HTMLElement>(onHeight: (height: number) => void) => {
  const [node, setNode] = useState<T | null>(null);

  useLayoutEffect(() => {
    if (!node) return undefined;
    onHeight(node.getBoundingClientRect().height);
    const observer = new ResizeObserver(() => onHeight(node.getBoundingClientRect().height));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, onHeight]);

  return setNode;
};

/** querySelectorAll as a typed array. */
export const queryAll = (root: ParentNode, selector: string): HTMLElement[] => {
  const found: HTMLElement[] = [];
  root.querySelectorAll<HTMLElement>(selector).forEach((element) => found.push(element));
  return found;
};

/** Keeps Tab inside a dialog. */
export const trapTab = (event: KeyboardEvent<HTMLElement>) => {
  if (event.key !== 'Tab') return;
  const focusable = queryAll(
    event.currentTarget,
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
  ).filter((element) => element.offsetParent !== null);
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === event.currentTarget)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
};
