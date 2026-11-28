import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchVenues } from "./venues";

afterEach(() => vi.unstubAllGlobals());

describe("fetchVenues", () => {
  it("joins every location with its chain", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      chains: [{ restaurantId: 1, slug: "aw", name: "A&W", category: "restaurant", brandColor: "#e36b0a", logoUrl: "/logos/aw.webp" }],
      locations: [
        { id: "loc-1", restaurantId: 1, latitude: 43.6, longitude: -79.4, openingHours: "24/7" },
        { id: "orphan", restaurantId: 99, latitude: 0, longitude: 0, openingHours: null },
      ],
    }))));
    const venues = await fetchVenues();
    expect(venues).toEqual([{
      locationId: "loc-1", restaurantId: 1, slug: "aw", name: "A&W", category: "restaurant", brandColor: "#e36b0a",
      logoUrl: "/logos/aw.webp", latitude: 43.6, longitude: -79.4, openingHours: "24/7",
    }]);
  });
});
