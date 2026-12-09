import { useEffect, useRef } from "react";

/**
 * useAutosave — run `onSave` once the writer stops typing (§1.2.1).
 *
 * `signature` is a string, not an object: a string compares by value, so the
 * effect only restarts when the text really changed. Passing an object would
 * restart it on every render, because a fresh object is never `===` the last.
 *
 * `onSave` is kept in a ref and is deliberately *not* a dependency. It closes
 * over the editor's text, so its identity changes on every keystroke; as a
 * dependency the timer would reset forever and never fire.
 *
 * Two guards against the classic autosave race:
 *   - a save already in flight is never started twice — the request is queued
 *     and replayed once the first one settles, so the newest text still lands;
 *   - rejections are swallowed here. The editor has already shown the error and
 *     kept the draft; letting it escape a timer callback would only produce an
 *     unhandled rejection nobody can catch.
 */
export function useAutosave({ signature, enabled, onSave, delay = 1500 }) {
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
  });

  const inFlight = useRef(false);
  const queued = useRef(false);

  useEffect(() => {
    if (!enabled) return undefined;

    const timer = setTimeout(async () => {
      if (inFlight.current) {
        queued.current = true;
        return;
      }

      inFlight.current = true;

      try {
        await onSaveRef.current();
      } catch {
        // Handled by the caller (error line + local draft).
      } finally {
        inFlight.current = false;

        if (queued.current) {
          queued.current = false;
          onSaveRef.current().catch(() => {});
        }
      }
    }, delay);

    // Clearing on every change *is* the debounce: only the last timer of a
    // burst of typing ever reaches the callback.
    return () => clearTimeout(timer);
  }, [signature, enabled, delay]);
}
