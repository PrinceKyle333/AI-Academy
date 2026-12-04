import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** True only on the client after hydration, so persisted (localStorage) state never mismatches SSR. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
