import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false vid förrendering och hydrering, true därefter. För vyer som beror på URL, datum eller localStorage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
