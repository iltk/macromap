import { describe, expect, it } from "vitest";
import { toVenues } from "./venues";

describe("toVenues", () => {
  it("joins each pin with its chain and drops unknown chains", () => {
    const chains = new Map([[1, { restaurantId: 1, slug: "aw", name: "A&W", category: "restaurant" as const, brandColor: "#e36b0a", logoUrl: "/logos/aw.webp" }]]);
    const venues = toVenues([
      { id: "loc-1", restaurantId: 1, latitude: 43.6, longitude: -79.4, openingHours: "24/7" },
      { id: "orphan", restaurantId: 99, latitude: 0, longitude: 0, openingHours: null },
    ], chains);
    expect(venues).toEqual([{
      locationId: "loc-1", restaurantId: 1, slug: "aw", name: "A&W", category: "restaurant", brandColor: "#e36b0a",
      logoUrl: "/logos/aw.webp", latitude: 43.6, longitude: -79.4, openingHours: "24/7",
    }]);
  });
});
