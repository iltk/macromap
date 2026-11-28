import { describe, expect, it } from "vitest";
import type { ItemRef } from "./compare";
import { totalsOf } from "./order";

const ref = (id: string, calories: number, protein: number): ItemRef => ({
  id, name: id, restaurantName: "A&W", restaurantSlug: "aw", servingSize: null, imageUrl: null, calories, protein, carbs: 10, fat: 5,
});

describe("totalsOf", () => {
  it("adds up an order by quantity", () => {
    expect(totalsOf([{ item: ref("burger", 500, 27), qty: 2 }, { item: ref("fries", 300, 4), qty: 1 }])).toEqual({
      calories: 1300, protein: 58, carbs: 30, fat: 15, count: 3,
    });
  });
});
