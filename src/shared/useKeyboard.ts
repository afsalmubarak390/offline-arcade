import { useEffect, useRef } from 'react';

export interface UseKeyboardOptions {
  paused?: boolean;
  enabled?: boolean;
  preventDefaultKeys?: readonly string[];
  allowInInputs?: boolean;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

/**
 * Paused-aware global keydown listener that skips editable inputs by default.
 */
export function useKeyboard(
  handler: (event: KeyboardEvent) => void,
  options: UseKeyboardOptions = {}
): void {
  const {
    paused = false,
    enabled = true,
    preventDefaultKeys = [],
    allowInInputs = false,
  } = options;
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const preventKeySignature = preventDefaultKeys.join('\u0000');

  useEffect(() => {
    if (!enabled || paused || typeof window === 'undefined') return;
    const preventSet = new Set(preventKeySignature ? preventKeySignature.split('\u0000') : []);

    const listener = (event: KeyboardEvent): void => {
      if (!allowInInputs && isEditableElement(event.target)) return;
      if (preventSet.has(event.key)) {
        event.preventDefault();
      }
      handlerRef.current(event);
    };

    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
    };
  }, [enabled, paused, allowInInputs, preventKeySignature]);
}
