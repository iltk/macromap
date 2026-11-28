import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import type { MapRef } from "react-map-gl/maplibre";
import { SiteHeader } from "../components/layout/SiteHeader";
import { MapContainer, type MapView, type OverviewPoint } from "../components/map/MapContainer";
import { HAS_MAP_KEY } from "../components/map/mapStyles";
import { MapFilters } from "../components/place/MapFilters";
import { NearbyList } from "../components/place/NearbyList";
import { PlaceDetails, type PlaceTab } from "../components/place/PlaceDetails";
import { SearchBar } from "../components/search/SearchBar";
import { Toast } from "../components/ui/Toast";
import { useMapVenues } from "../hooks/useMapVenues";
import { useBottomSheet } from "../hooks/useBottomSheet";
import { useGeolocation } from "../hooks/useGeolocation";
import { useLocationDetails } from "../hooks/useLocationDetails";
import { useNow } from "../hooks/useNow";
import { useToast } from "../hooks/useToast";
import { useApi } from "../hooks/useApi";
import { useCellPins } from "../hooks/useCellPins";
import { useRestaurantSummaries } from "../hooks/useRestaurantSummaries";
import { fetchNearest, fetchOverview, toVenues } from "../api/venues";
import { addRecent, toPlaceRef, type PlaceRef } from "../stores/places";
import type { Coordinates, MenuItemHit, RestaurantHit, Venue } from "../types/venues";
import { type MapFilterState } from "../utils/filter";
import { TORONTO, distanceMeters } from "../utils/geo";
import { cellsAround, cellsInBounds } from "../utils/cells";

// a position counts as covered when a location is this close
const COVERAGE_RADIUS_M = 25_000;
const FIT_RADIUS_M = 60_000;
// the list beside the map shows places this close to the map's centre, even when zoomed out
const LIST_RADIUS_M = 10_000;
const isDesktop = () => window.matchMedia("(min-width: 768px)").matches;

export function MapPage() {
  const mapRef = useRef<MapRef>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: summaries, error: chainsError } = useRestaurantSummaries();
  const { coords: userPosition } = useGeolocation();
  const now = useNow();
  const toast = useToast();

  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get("place"));
  const [tab, setTab] = useState<PlaceTab>("menu");
  const [focusItemId, setFocusItemId] = useState<string | null>(null);
  const [scrollToFocus, setScrollToFocus] = useState(true);
  const [filters, setFilters] = useState<MapFilterState>(() => ({
    openNow: false,
    category: null,
    chain: searchParams.get("chain"),
  }));
  const [view, setView] = useState<MapView | null>(null);
  const center = view?.center ?? TORONTO;

  // only the cells on screen are downloaded; zoomed out past MAX_CELLS the map shows counts instead
  const viewCells = useMemo(() => (view ? cellsInBounds(view.bounds) : []), [view]);
  const overviewMode = view !== null && viewCells.length === 0;
  const userCells = useMemo(() => (userPosition ? cellsAround(userPosition, COVERAGE_RADIUS_M) : []), [userPosition]);
  const cellKeys = useMemo(
    () => [...viewCells, ...(view ? cellsAround(view.center, LIST_RADIUS_M) : []), ...userCells],
    [viewCells, view, userCells],
  );
  const cells = useCellPins(cellKeys);
  const chainsById = useMemo(() => new Map((summaries ?? []).map((r) => [r.restaurantId, r] as const)), [summaries]);
  const venues = useMemo(() => toVenues(cells.pins, chainsById), [cells.pins, chainsById]);

  // whether the viewer is near any location; null until the cells around them have arrived
  const userCovered = useMemo(() => {
    if (!userPosition || !userCells.every(cells.isLoaded) || chainsById.size === 0) return null;
    return venues.some((v) => distanceMeters(userPosition, { lat: v.latitude, lng: v.longitude }) <= COVERAGE_RADIUS_M);
  }, [userPosition, userCells, cells, venues, chainsById]);
  const origin = (): Coordinates => (userPosition && userCovered ? userPosition : center);
  const [mapReady, setMapReady] = useState(false);
  const { containerRef, height: sheetHeight, dragging, handleProps, snap, reveal } = useBottomSheet(
    searchParams.get("place") ? "half" : "peek",
  );
  const { details, isLoading, error, retry } = useLocationDetails(selectedId);

  const pendingFly = useRef<string | null>(selectedId);
  const [initialChain] = useState(() => (!selectedId ? filters.chain : null));
  const pendingFitChain = useRef<string | null>(initialChain);
  const centeredOnUser = useRef(Boolean(selectedId) || initialChain !== null);

  useEffect(() => {
    document.title = "MacroMap";
  }, []);

  const { visible: visibleVenues, hiddenUnknownHours } = useMapVenues(venues, filters, now);

  const overview = useApi(overviewMode ? "overview" : null, (signal) => fetchOverview(signal), { keepPrevious: true });
  const overviewPoints: OverviewPoint[] = useMemo(() => {
    if (!overviewMode) return [];
    return (overview.data ?? []).filter((o) => {
      const chain = chainsById.get(o.restaurantId);
      return chain && (!filters.chain || chain.slug === filters.chain) && (!filters.category || chain.category === filters.category);
    });
  }, [overviewMode, overview.data, chainsById, filters.chain, filters.category]);

  const selectedVenue: Venue | null = useMemo(() => {
    if (!selectedId) return null;
    return venues.find((v) => v.locationId === selectedId) ?? (details?.locationId === selectedId ? { ...details } : null);
  }, [selectedId, venues, details]);

  const flyTo = useCallback((lat: number, lng: number, zoom = 15) => {
    const map = mapRef.current;
    if (!map) return;
    const bottom = isDesktop() ? 0 : (sheetRef.current?.offsetHeight ?? 0);
    map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), zoom), padding: { top: 0, left: 0, right: 0, bottom }, duration: 800, essential: true });
  }, []);

  const selectLocation = useCallback(
    (id: string | null, opts: { tab?: PlaceTab; focusItemId?: string | null; scroll?: boolean; at?: Coordinates } = {}) => {
      setSelectedId(id);
      setTab(opts.tab ?? "menu");
      setFocusItemId(opts.focusItemId ?? null);
      setScrollToFocus(opts.scroll ?? true);
      if (!id) return;
      reveal();
      const pin = venues.find((v) => v.locationId === id);
      if (pin) flyTo(pin.latitude, pin.longitude);
      else if (opts.at) flyTo(opts.at.lat, opts.at.lng);
      else pendingFly.current = id;
    },
    [venues, flyTo, reveal],
  );

  useEffect(() => {
    if (details) addRecent(toPlaceRef(details));
  }, [details]);

  useEffect(() => {
    if (mapReady && details && pendingFly.current === details.locationId) {
      pendingFly.current = null;
      flyTo(details.latitude, details.longitude);
    }
  }, [mapReady, details, flyTo]);

  useEffect(() => {
    if (!mapReady || !userPosition || centeredOnUser.current || userCovered === null) return;
    centeredOnUser.current = true;
    if (userCovered) {
      mapRef.current?.flyTo({ center: [userPosition.lng, userPosition.lat], zoom: 15, duration: 1000 });
    }
  }, [mapReady, userPosition, userCovered]);

  // opened with ?chain=: show that chain's locations near the viewer (or the nearest few)
  useEffect(() => {
    const slug = pendingFitChain.current;
    if (!mapReady || !slug || (userPosition && userCovered === null)) return;
    pendingFitChain.current = null;
    const from = userPosition && userCovered ? userPosition : center;
    fetchNearest(slug, from, 50)
      .then((all) => {
        const near = all.filter((p) => p.distanceMeters <= FIT_RADIUS_M);
        const pts = near.length > 0 ? near : all.slice(0, 5);
        if (pts.length === 0) return;
        const lngs = pts.map((p) => p.longitude);
        const lats = pts.map((p) => p.latitude);
        mapRef.current?.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: 60, maxZoom: 15, duration: 800 },
        );
      })
      .catch(() => toast.show("Couldn't load that chain's locations"));
  }, [mapReady, userPosition, center, userCovered, toast]);

  useEffect(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (selectedId) next.set("place", selectedId);
        else next.delete("place");
        if (filters.chain) next.set("chain", filters.chain);
        else next.delete("chain");
        next.delete("goal"); // old links from the removed goal filter
        return next;
      },
      { replace: true },
    );
  }, [selectedId, filters.chain, setSearchParams]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !(e.target instanceof HTMLInputElement) && !document.querySelector('[role="dialog"]')) selectLocation(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectLocation]);


  /** Opens the chain's location closest to the viewer (or to the map's centre). */
  const openNearest = (slug: string, name: string, opts: { focusItemId?: string } = {}) => {
    fetchNearest(slug, origin(), 1)
      .then(([n]) => {
        if (n) selectLocation(n.id, { ...opts, at: { lat: n.latitude, lng: n.longitude } });
        else toast.show(`No ${name} locations on the map`);
      })
      .catch(() => toast.show(`Couldn't find a ${name} near you`));
  };
  const handleSelectRestaurant = (hit: RestaurantHit) => {
    setFilters((f) => ({ ...f, chain: hit.slug }));
    openNearest(hit.slug, hit.name);
  };
  const handleSelectItem = (hit: MenuItemHit) => openNearest(hit.restaurantSlug, hit.restaurantName, { focusItemId: hit.id });
  const handleSelectPlace = (place: PlaceRef) => {
    if (venues.some((v) => v.locationId === place.locationId)) selectLocation(place.locationId);
    else {
      setSelectedId(place.locationId);
      reveal();
      flyTo(place.latitude, place.longitude);
    }
  };

  const copy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.show(message);
    } catch {
      toast.show("Couldn't copy to clipboard");
    }
  };
  const handleShare = () => {
    if (!selectedId) return;
    const url = `${window.location.origin}/?place=${selectedId}`;
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) navigator.share({ title: details?.name ?? "MacroMap", url }).catch(() => {});
    else void copy(url, "Link copied");
  };

  const outsideCoverage = userCovered === false;
  const loadingPlaces = overviewMode ? overview.isLoading && !overview.data : cells.isLoading && venues.length === 0;
  const loadError = cells.error ?? overview.error ?? chainsError;

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden">
      <SiteHeader fullWidth />
      <div ref={containerRef} className="relative flex min-h-0 flex-1">
        {/* panel: left column on desktop, bottom sheet on mobile */}
        <aside
          ref={sheetRef}
          aria-label="Places"
          style={{ "--sheet-h": `${sheetHeight}px` } as React.CSSProperties}
          className={`absolute inset-x-0 bottom-0 z-20 flex h-(--sheet-h) flex-col rounded-t-xl border-t border-gray-200 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.08)] md:static md:h-auto md:w-[400px] md:shrink-0 md:rounded-none md:border-t-0 md:border-r md:shadow-none ${
            dragging ? "" : "transition-[height] duration-200 ease-out"
          }`}
        >
          <button
            type="button"
            {...handleProps}
            aria-label={`List size: ${snap}. Drag or tap to resize`}
            className="flex cursor-grab touch-none justify-center pt-2 pb-2 active:cursor-grabbing md:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-gray-300" />
          </button>
          <div className="space-y-2 border-b border-gray-200 px-3 pt-1 pb-3 md:pt-3">
            <SearchBar onSelectRestaurant={handleSelectRestaurant} onSelectItem={handleSelectItem} onSelectPlace={handleSelectPlace} />
            <MapFilters chains={summaries ?? []} value={filters} onChange={setFilters} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {selectedId ? (
              <PlaceDetails
                details={details}
                isLoading={isLoading}
                error={error}
                onRetry={retry}
                onBack={() => selectLocation(null)}
                userPosition={userPosition}
                tab={tab}
                onTabChange={setTab}
                focusItemId={focusItemId}
                scrollToFocus={scrollToFocus}
                onShare={handleShare}
                onCopy={copy}
              />
            ) : (
              <NearbyList
                venues={visibleVenues}
                center={center}
                userPosition={userPosition}
                now={now}
                onPick={(id, itemId) => selectLocation(id, { focusItemId: itemId, scroll: false })}
              />
            )}
          </div>
        </aside>

        <div className="absolute inset-0 md:relative md:inset-auto md:flex-1">
          <MapContainer
            mapRef={mapRef}
            userPosition={userPosition}
            venues={overviewMode ? [] : visibleVenues}
            overview={overviewPoints}
            selectedVenue={selectedVenue}
            onSelectVenue={(id) => selectLocation(id)}
            onReady={() => setMapReady(true)}
            onViewChange={setView}
            onLocateMe={() => userPosition && mapRef.current?.flyTo({ center: [userPosition.lng, userPosition.lat], zoom: 15, duration: 800 })}
          />
          <div className="pointer-events-none absolute top-3 left-3 flex max-w-[60%] flex-col items-start gap-1.5">
            {loadingPlaces && <Note>Loading places…</Note>}
            {!HAS_MAP_KEY && <Note>Missing VITE_MAPTILER_KEY in web/.env.local</Note>}
            {outsideCoverage && <Note>MacroMap covers Ontario for now</Note>}
            {filters.openNow && overviewMode && <Note>Zoom in to see which places are open</Note>}
            {filters.openNow && !overviewMode && hiddenUnknownHours > 0 && <Note>{hiddenUnknownHours} places hidden: hours unknown</Note>}
          </div>
        </div>
      </div>

      <Toast message={loadError ? "Couldn't load places. Is the API running?" : null} tone="error" />
      <Toast message={toast.message} />
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md border border-gray-200 bg-white/95 px-2.5 py-1 text-xs text-gray-700 shadow-sm">{children}</span>;
}
