import { isVenueCategory } from "../constants/categories";
import type {
  Coordinates,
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

/** One location from GET /api/pins/{x}/{y}; the chain's name, colour and logo come from GET /api/restaurants. */
export interface Pin {
  id: string;
  restaurantId: number;
  latitude: number;
  longitude: number;
  openingHours: string | null;
}

/** A chain's locations in one map cell, placed at their average position (GET /api/pins/overview). */
export interface OverviewCell {
  restaurantId: number;
  latitude: number;
  longitude: number;
  count: number;
}

export interface NearbyPin {
  id: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
}

/** Locations in one cell, by its "x/y" key. */
export function fetchCell(key: string, signal?: AbortSignal): Promise<Pin[]> {
  return getJson<Pin[]>(`/api/pins/${key}`, signal);
}

export function fetchOverview(signal?: AbortSignal): Promise<OverviewCell[]> {
  return getJson<OverviewCell[]>("/api/pins/overview", signal);
}

/** The closest locations of one chain to a point, closest first. */
export function fetchNearest(slug: string, from: Coordinates, limit = 1, signal?: AbortSignal): Promise<NearbyPin[]> {
  const q = new URLSearchParams({ lat: String(from.lat), lng: String(from.lng), limit: String(limit) });
  return getJson<NearbyPin[]>(`/api/restaurants/${encodeURIComponent(slug)}/nearest?${q}`, signal);
}

type Chain = Pick<RestaurantSummary, "restaurantId" | "slug" | "name" | "category" | "brandColor" | "logoUrl">;

/** Pins joined with their chain; pins of chains we don't know about are dropped. */
export function toVenues(pins: Pin[], chains: Map<number, Chain>): Venue[] {
  return pins.flatMap((l) => {
    const c = chains.get(l.restaurantId);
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
