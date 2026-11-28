import { describe, expect, it } from "vitest";
import { distanceMeters, formatDistance, nearest } from "./geo";

describe("geo", () => {
  it("measures distance on the earth's surface", () => {
    // Toronto city hall to Union Station is about 1 km
    const d = distanceMeters({ lat: 43.6534, lng: -79.3841 }, { lat: 43.6453, lng: -79.3806 });
    expect(d).toBeGreaterThan(850);
    expect(d).toBeLessThan(1000);
  });

  it("formats metres and kilometres", () => {
    expect(formatDistance(240)).toMatch(/240\s?m/);
    expect(formatDistance(2400)).toMatch(/2\.4\s?km/);
  });

  it("finds the nearest point", () => {
    const pts = [{ id: "far", latitude: 45.42, longitude: -75.69 }, { id: "near", latitude: 43.65, longitude: -79.38 }];
    expect(nearest(pts, { lat: 43.66, lng: -79.39 })?.id).toBe("near");
  });
});
