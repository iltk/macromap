import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { fetchRestaurantMenu } from "../api/venues";
import { SiteHeader } from "../components/layout/SiteHeader";
import { MenuList } from "../components/menu/MenuList";
import { MenuToolbar } from "../components/menu/MenuToolbar";
import { RestaurantLogo } from "../components/restaurants/RestaurantLogo";
import { Icon } from "../components/ui/icons";
import { ui } from "../components/ui/styles";
import { useApi } from "../hooks/useApi";
import type { RestaurantMenu } from "../types/venues";
import { DEFAULT_QUERY, menuSections, queryMenu, type MenuQuery } from "../utils/menuQuery";
import { EmptyState } from "../components/ui/EmptyState";
import { Segmented } from "../components/ui/Segmented";

export function RestaurantMenuPage() {
  const { slug = "" } = useParams();
  const { data, error, isLoading, retry } = useApi(`menu:${slug}`, (signal) => fetchRestaurantMenu(slug, signal));

  useEffect(() => {
    if (data) document.title = `${data.name} menu: calories and macros · MacroMap`;
  }, [data]);

  return (
    <div className="min-h-dvh bg-page">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:px-5">
        <Link to="/restaurants" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
          <Icon name="arrowBack" className="h-4 w-4" />
          Restaurants
        </Link>
        {error ? (
          <div className="mt-6 text-sm">
            <p className="text-gray-900">{error === "Not found" ? "We couldn't find that restaurant." : "Couldn't load this menu."}</p>
            {error !== "Not found" && (
              <button type="button" onClick={retry} className={`mt-3 ${ui.btn}`}>
                Try again
              </button>
            )}
          </div>
        ) : isLoading || !data ? (
          <div className="mt-6 h-72 animate-pulse rounded-lg border border-gray-200 bg-white" aria-label="Loading" />
        ) : (
          <MenuView key={data.slug} restaurant={data} />
        )}
      </main>
    </div>
  );
}

function MenuView({ restaurant }: { restaurant: RestaurantMenu }) {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState<MenuQuery>(DEFAULT_QUERY);
  const focusItemId = searchParams.get("item");
  const [view, setView] = useState<"cards" | "table">("cards");
  const { menu } = restaurant;

  const result = useMemo(
    () => queryMenu(menu, query),
    [menu, query],
  );

  return (
    <>
      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <RestaurantLogo name={restaurant.name} brandColor={restaurant.brandColor} category={restaurant.category} logoUrl={restaurant.logoUrl} size="lg" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{restaurant.name}</h1>
            {restaurant.description && <p className="mt-0.5 text-gray-600">{restaurant.description}</p>}
            <p className="mt-1 text-sm text-gray-500">
              {menu.length} menu items · {restaurant.locationCount} locations in Ontario
            </p>
            <SourceNote restaurant={restaurant} />
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link to={`/?chain=${restaurant.slug}`} className={ui.btnPrimary}>
            <Icon name="place" className="h-4 w-4" />
            View on map
          </Link>
          {menu.length > 0 && (
            <Link to={`/build?r=${restaurant.slug}`} className={ui.btn}>
              Build a meal
            </Link>
          )}
          {restaurant.website && (
            <a href={restaurant.website} target="_blank" rel="noreferrer" className={`self-center px-1 text-sm ${ui.link}`}>
              Website
            </a>
          )}
        </div>
      </header>

      {menu.length === 0 ? (
        <div className="mt-8 rounded-lg border border-gray-200 bg-white">
          <EmptyState
            art="plate"
            title="No nutrition info yet"
            text={`We haven't added ${restaurant.name}'s menu yet. You can still find its locations.`}
            action={
              <Link to={`/?chain=${restaurant.slug}`} className={ui.btnPrimary}>
                View on map
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          <div className="space-y-3">
            <MenuToolbar
              layout="row"
              query={query}
              onChange={setQuery}
              sections={menuSections(menu)}
              total={menu.length}
              shown={result.items.length}
              placeholder={`Search ${restaurant.name}'s menu`}
            />
          </div>

          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-end gap-3">
              <Segmented
                label="View"
                value={view}
                onChange={setView}
                options={[
                  { value: "cards", label: "Cards" },
                  { value: "table", label: "Table" },
                ]}
              />
            </div>
            {result.items.length === 0 ? (
              <div className="rounded-lg border border-gray-200 bg-white">
                <EmptyState art="plate" title="Nothing on this menu matches" text="Try another section, clear the search, or turn off “Only items that fit”." />
              </div>
            ) : (
              <MenuList
                items={result.items}
                sort={query.sort}
                onSort={(sort) => setQuery((q) => ({ ...q, sort }))}
                restaurantName={restaurant.name}
                restaurantSlug={restaurant.slug}
                focusItemId={focusItemId}
                layout={view}
              />
            )}
            <p className="text-xs text-gray-500">
              Values are approximate, from published restaurant nutrition information. Items marked with a warning
              have numbers that don't add up in the source.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

/** Where the numbers come from, so a 2021 guide or a third-party copy doesn't look as solid as this year's official one. */
function SourceNote({ restaurant }: { restaurant: RestaurantMenu }) {
  if (!restaurant.source) return null;
  const year = restaurant.sourceDate ? Number(restaurant.sourceDate.slice(0, 4)) : null;
  const old = year != null && new Date().getFullYear() - year >= 2;
  return (
    <p className="mt-1 text-xs text-gray-500">
      Nutrition from {restaurant.source}
      {(restaurant.thirdParty || old) && (
        <span className="ml-1.5 rounded bg-warn-soft px-1.5 py-0.5 font-medium text-warn-ink">
          {restaurant.thirdParty ? "Not the chain's own guide" : `From ${year}: the menu may have changed`}
        </span>
      )}
    </p>
  );
}
