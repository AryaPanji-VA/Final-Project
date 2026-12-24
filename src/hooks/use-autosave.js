import { useEffect, useRef } from "react";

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
        void 0;
      } finally {
        inFlight.current = false;

        if (queued.current) {
          queued.current = false;
          onSaveRef.current().catch(() => {});
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [signature, enabled, delay]);
}
