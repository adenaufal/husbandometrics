import { RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from '../../lib/i18n';
import { SELECT_COPY } from './strings';
import { delaCoverage } from './format';

export const useCopy = () => {
  const { language } = useTranslation();
  return SELECT_COPY[language] ?? SELECT_COPY.en;
};

export const useMediaQuery = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );

/**
 * The ranges Dela Gothic One covers, re-read whenever a font finishes loading:
 * the faces only exist once the Google stylesheet has been parsed.
 */
export const useDelaCoverage = () => {
  const [coverage, setCoverage] = useState(delaCoverage);
  useEffect(() => {
    if (!document.fonts) return;
    const refresh = () => setCoverage((current) => current ?? delaCoverage());
    document.fonts.addEventListener('loadingdone', refresh);
    document.fonts.ready.then(refresh);
    return () => document.fonts.removeEventListener('loadingdone', refresh);
  }, []);
  return coverage;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal behaviour shared by the sheets and the methodology overlay: focus moves
 * in on open, Tab stays inside, Escape closes, and focus returns to whatever
 * `restore` names (or to where it was) on close.
 */
export const useModal = (
  open: boolean,
  container: RefObject<HTMLElement | null>,
  onClose: () => void,
  options: { initial?: RefObject<HTMLElement | null>; restore?: () => HTMLElement | null } = {},
) => {
  const closeRef = useRef(onClose);
  const optionsRef = useRef(options);
  closeRef.current = onClose;
  optionsRef.current = options;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const target = optionsRef.current.initial?.current ?? container.current;
    target?.focus({ preventScroll: true });

    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !container.current) return;
      const items = [...container.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (element) => element.offsetParent !== null || element === document.activeElement,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !container.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !container.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      const restore = optionsRef.current.restore?.() ?? previous;
      restore?.focus({ preventScroll: false });
    };
  }, [open, container]);
};

/** Closes a popover on a pointer press outside it, or on Escape. */
export const useDismiss = (
  open: boolean,
  refs: Array<RefObject<HTMLElement | null>>,
  onDismiss: (reason: 'outside' | 'escape') => void,
) => {
  const dismissRef = useRef(onDismiss);
  const refsRef = useRef(refs);
  dismissRef.current = onDismiss;
  refsRef.current = refs;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (refsRef.current.some((ref) => ref.current?.contains(target))) return;
      dismissRef.current('outside');
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismissRef.current('escape');
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
};
