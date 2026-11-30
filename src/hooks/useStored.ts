import { useCallback, useEffect, useState } from "react";

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
};

/** State saved in this browser. Tabs stay in sync through the storage event
 *  and a same-tab custom event. Works (without saving) when storage is blocked. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => read(key, fallback));

  useEffect(() => {
    const sync = (e: Event) => {
      const k = e instanceof StorageEvent ? e.key : (e as CustomEvent<string>).detail;
      if (k === key) setValue(read(key, fallback));
    };
    window.addEventListener("storage", sync);
    window.addEventListener("rh-store", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("rh-store", sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
          queueMicrotask(() => window.dispatchEvent(new CustomEvent("rh-store", { detail: key })));
        } catch {
          /* storage blocked: keep in memory only */
        }
        return v;
      });
    },
    [key],
  );

  return [value, set] as const;
}
