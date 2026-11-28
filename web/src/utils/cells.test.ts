import { describe, expect, it } from "vitest";
import { cellCount, cellsAround, cellsInBounds } from "./cells";

describe("cells", () => {
  it("rounds west and south down, like the API", () => {
    // downtown Toronto: -79.38 / 0.5 = -158.76 -> -159
    expect(cellsInBounds({ west: -79.4, south: 43.6, east: -79.3, north: 43.7 })).toEqual(["-159/87"]);
  });

  it("lists every cell a box touches", () => {
    expect(cellsInBounds({ west: -80.1, south: 43.4, east: -79.1, north: 43.9 })).toHaveLength(3 * 2);
  });

  it("gives up when the view is too big for pins", () => {
    const ontario = { west: -95, south: 41.7, east: -74, north: 57 };
    expect(cellCount(ontario)).toBeGreaterThan(24);
    expect(cellsInBounds(ontario)).toEqual([]);
  });

  it("covers a radius around a point", () => {
    const keys = cellsAround({ lat: 43.65, lng: -79.38 }, 25_000);
    expect(keys).toContain("-159/87");
    expect(keys.length).toBeGreaterThan(1);
  });
});
