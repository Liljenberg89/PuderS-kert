import { getResort } from "@pudersakert/core";
import { useSyncExternalStore } from "react";

export const FAVORITES_KEY = "pudersakert:favoriter";

const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; ids: readonly string[] } = {
  raw: null,
  ids: EMPTY,
};

function parse(raw: string | null): readonly string[] {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    // Ort-id som inte längre finns ignoreras tyst.
    return value.filter(
      (id): id is string =>
        typeof id === "string" && getResort(id) !== undefined,
    );
  } catch {
    return EMPTY;
  }
}

/** Samma array så länge innehållet i localStorage är oförändrat, som useSyncExternalStore kräver. */
function getSnapshot(): readonly string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(FAVORITES_KEY);
  } catch {
    // localStorage kan vara avstängt. Då finns inga favoriter.
  }
  if (raw !== cache.raw) cache = { raw, ids: parse(raw) };
  return cache.ids;
}

const getServerSnapshot = () => EMPTY;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === FAVORITES_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(ids: readonly string[]) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

export interface Favorites {
  ids: readonly string[];
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
}

/** Favoriter i localStorage, delade mellan komponenter och flikar. Tom lista vid förrendering. */
export function useFavorites(): Favorites {
  const ids = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    ids,
    isFavorite: (id) => ids.includes(id),
    toggle: (id) => {
      const current = getSnapshot();
      write(
        current.includes(id)
          ? current.filter((x) => x !== id)
          : [...current, id],
      );
    },
  };
}
