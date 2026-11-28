import { useMemo } from "react";
import { useRestaurantSummaries } from "../../hooks/useRestaurantSummaries";
import type { Coordinates, Venue } from "../../types/venues";
import { distanceMeters, formatDistance } from "../../utils/geo";
import { getOpenStatus } from "../../utils/openingHours";
import { RestaurantLogo } from "../restaurants/RestaurantLogo";
import { EmptyState } from "../ui/EmptyState";

const MAX_RESULTS = 30;
const RADII_M = [1000, 2000, 4000, 8000, 20000];

export function NearbyList({
  venues,
  center,
  userPosition,
  now,
  onPick,
}: {
  venues: Venue[];
  center: Coordinates;
  userPosition: Coordinates | null;
  now: Date;
  onPick: (locationId: string, itemId: string | null) => void;
}) {
  const { menuSizes } = useRestaurantSummaries();

  const nearby = useMemo(() => {
    const all = venues
      .map((v) => ({ venue: v, d: distanceMeters(center, { lat: v.latitude, lng: v.longitude }) }))
      .sort((a, b) => a.d - b.d);
    const radius = RADII_M.find((r) => all.filter((x) => x.d <= r).length >= 10) ?? RADII_M[RADII_M.length - 1];
    return all.filter((x) => x.d <= radius).slice(0, MAX_RESULTS).map((x) => x.venue);
  }, [venues, center]);

  const rows = useMemo(
    () =>
      nearby
        .map((v) => ({
          venue: v,
          distance: distanceMeters(userPosition ?? center, { lat: v.latitude, lng: v.longitude }),
          menuSize: menuSizes.get(v.slug),
          status: getOpenStatus(v.openingHours, now),
        }))
        .sort((a, b) => a.distance - b.distance),
    [nearby, menuSizes, userPosition, center, now],
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-2.5">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{rows.length} places</span> in this area
        </p>
        <span className="text-xs text-gray-500">Closest first</span>
      </div>

      {rows.length === 0 ? (
        <EmptyState size="sm" art="plate" title="No places here" text="Zoom out or move the map, or clear the filters above." />
      ) : (
        <ul className="divide-y divide-gray-200">
          {rows.map(({ venue, distance, status, menuSize }) => (
            <li key={venue.locationId} className="hover:bg-row-hover">
              <button type="button" onClick={() => onPick(venue.locationId, null)} className="flex w-full min-w-0 gap-3 px-4 py-3 text-left">
                <RestaurantLogo name={venue.name} brandColor={venue.brandColor} category={venue.category} logoUrl={venue.logoUrl} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-gray-900">{venue.name}</span>
                    <span className="shrink-0 text-xs text-gray-500 tabular-nums">{formatDistance(distance)}</span>
                  </span>
                  {status && (
                    <span className={`block text-xs ${status.open ? "text-success-ink" : "text-danger-ink"}`}>{status.label}</span>
                  )}
                  {menuSize !== undefined && (
                    <span className="mt-1 block text-xs text-gray-600">{menuSize} menu items with nutrition info</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
