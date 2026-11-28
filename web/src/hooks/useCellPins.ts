import { useEffect, useMemo, useReducer, useState } from "react";
import { fetchCell, type Pin } from "../api/venues";

// shared by every map on the page; a cell is fetched once per visit (the API also sends a 5-minute max-age)
const loaded = new Map<string, Pin[]>();
const pending = new Map<string, Promise<void>>();
const failed = new Set<string>();

function load(key: string): Promise<void> {
  let p = pending.get(key);
  if (!p) {
    p = fetchCell(key)
      .then((pins) => {
        loaded.set(key, pins);
        failed.delete(key);
      })
      .catch((err: unknown) => {
        failed.add(key);
        throw err;
      })
      .finally(() => pending.delete(key));
    pending.set(key, p);
  }
  return p;
}

/** Pins in the given cells, fetching the ones not seen yet. A failed cell is tried again the next time it's asked for. */
export function useCellPins(keys: string[]) {
  const [version, bump] = useReducer((n: number) => n + 1, 0);
  const [error, setError] = useState<string | null>(null);
  const keyList = [...new Set(keys)].sort().join(",");

  useEffect(() => {
    let live = true;
    const missing = keyList ? keyList.split(",").filter((k) => !loaded.has(k)) : [];
    for (const key of missing) {
      load(key)
        .then(() => live && setError(null))
        .catch((err: unknown) => live && setError(err instanceof Error ? err.message : "Unknown error"))
        .finally(() => live && bump());
    }
    return () => {
      live = false;
    };
  }, [keyList]);

  return useMemo(() => {
    const list = keyList ? keyList.split(",") : [];
    return {
      pins: list.flatMap((k) => loaded.get(k) ?? []),
      /** cells of `keys` that have arrived */
      isLoaded: (k: string) => loaded.has(k),
      isLoading: list.some((k) => !loaded.has(k) && !failed.has(k)),
      error,
    };
    // version: re-read the cache after a cell arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyList, version, error]);
}
