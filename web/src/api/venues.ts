import { isVenueCategory } from "../constants/categories";
import type {
  LocationDetails,
  RestaurantMenu,
  RestaurantSummary,
  SearchResponse,
  Venue,
  VenueCategory,
} from "../types/venues";

/** The DB may hold free-form categories (e.g. "Japanese"); the map only styles a few. */
const normalizeCategory = (c: string): VenueCategory => (isVenueCategory(c) ? c : "restaurant");

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(
      response.status === 404 ? "Not found" : `Request failed (${response.status})`,
    );
  }
  return (await response.json()) as T;
}

interface PinsResponse {
  chains: { restaurantId: number; slug: string; name: string; category: string; brandColor: string | null; logoUrl: string | null }[];
  locations: { id: string; restaurantId: number; latitude: number; longitude: number; openingHours: string | null }[];
}

/** Every location, joined with its chain (the API sends each chain once). */
export function fetchVenues(signal?: AbortSignal): Promise<Venue[]> {
  return getJson<PinsResponse>("/api/restaurants/pins", signal).then(({ chains, locations }) => {
    const byId = new Map(chains.map((c) => [c.restaurantId, c] as const));
    return locations.flatMap((l) => {
      const c = byId.get(l.restaurantId);
      if (!c) return [];
      return [{
        locationId: l.id,
        restaurantId: c.restaurantId,
        slug: c.slug,
        name: c.name,
        category: normalizeCategory(c.category),
        brandColor: c.brandColor,
        logoUrl: c.logoUrl,
        latitude: l.latitude,
        longitude: l.longitude,
        openingHours: l.openingHours,
      }];
    });
  });
}

export function fetchLocationDetails(
  locationId: string,
  signal?: AbortSignal,
): Promise<LocationDetails> {
  return getJson<LocationDetails>(
    `/api/locations/${encodeURIComponent(locationId)}`,
    signal,
  ).then((d) => ({ ...d, category: normalizeCategory(d.category) }));
}

export function searchPlaces(
  query: string,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  return getJson<SearchResponse>(
    `/api/search?q=${encodeURIComponent(query)}`,
    signal,
  ).then((r) => ({
    ...r,
    restaurants: r.restaurants.map((h) => ({ ...h, category: normalizeCategory(h.category) })),
  }));
}

export function fetchRestaurants(signal?: AbortSignal): Promise<RestaurantSummary[]> {
  return getJson<RestaurantSummary[]>("/api/restaurants", signal).then((rs) =>
    rs.map((r) => ({ ...r, category: normalizeCategory(r.category) })),
  );
}

export function fetchRestaurantMenu(slug: string, signal?: AbortSignal): Promise<RestaurantMenu> {
  return getJson<RestaurantMenu>(`/api/restaurants/${encodeURIComponent(slug)}`, signal).then(
    (r) => ({ ...r, category: normalizeCategory(r.category) }),
  );
}
