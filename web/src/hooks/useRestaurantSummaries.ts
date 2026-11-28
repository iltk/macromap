import { useMemo } from "react";
import { fetchRestaurants } from "../api/venues";
import { useApi } from "./useApi";

/** Every restaurant with its counts, plus a slug -> menu size map. */
export function useRestaurantSummaries() {
  const result = useApi("restaurants", (signal) => fetchRestaurants(signal), { keepPrevious: true });
  const menuSizes = useMemo(() => new Map((result.data ?? []).map((r) => [r.slug, r.menuItemCount] as const)), [result.data]);
  return { ...result, menuSizes };
}
