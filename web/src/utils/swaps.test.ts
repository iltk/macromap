import { describe, expect, it } from "vitest";
import type { MenuItem } from "../types/venues";
import { lighterSwap } from "./swaps";

const item = (id: string, size: string | null, calories: number, protein: number): MenuItem => ({
  id, name: id, size, menuCategory: "Sandwiches", calories, protein, carbs: 40, fat: 10, servingG: null, description: null,
  needsCheck: false, shareable: false, imageUrl: null,
});

describe("lighterSwap", () => {
  const menu = [item("club-6", '6"', 470, 26), item("chicken-6", '6"', 310, 25), item("rancher-ft", "Footlong", 980, 52), item("chicken-ft", "Footlong", 620, 50)];

  it("offers a lighter item of the same size", () => {
    expect(lighterSwap({ ...menu[2], section: "Sandwiches" }, menu)?.item.id).toBe("chicken-ft");
    expect(lighterSwap({ ...menu[0], section: "Sandwiches" }, menu)?.item.id).toBe("chicken-6");
  });

  it("never swaps across sizes", () => {
    const onlySix = [menu[0], menu[1], menu[2]];
    expect(lighterSwap({ ...menu[2], section: "Sandwiches" }, onlySix)).toBeNull();
  });
});
