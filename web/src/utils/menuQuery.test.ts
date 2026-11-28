import { describe, expect, it } from "vitest";
import type { MenuItem } from "../types/venues";
import { groupDishes, menuSections, queryMenu } from "./menuQuery";

const item = (id: string, name: string, section: string, size: string | null, calories: number, protein = 10): MenuItem => ({
  id, name, size, menuCategory: section, calories, protein, carbs: 10, fat: 10, servingG: null, description: null,
  needsCheck: false, shareable: false, imageUrl: null,
});

const menu = [
  item("1", "Fries", "Sides", "Small", 230),
  item("2", "Burger", "Burgers", null, 500, 27),
  item("3", "Fries", "Sides", "Large", 490),
  item("4", "Fries", "Sides", "Medium", 350),
  item("5", "Cookie", "Sides", null, 180, 2),
];

describe("groupDishes", () => {
  it("puts a dish's sizes together at its first size, even when the guide lists them apart", () => {
    const dishes = groupDishes(menu, "menu");
    expect(dishes.map((d) => d.variants.map((v) => v.id))).toEqual([["1", "3", "4"], ["2"], ["5"]]);
  });

  it("keeps one row per item in a list sorted by numbers", () => {
    expect(groupDishes(menu, "calories")).toHaveLength(5);
  });

  it("never merges items without a size", () => {
    const twins = [item("a", "Wings", "Mains", null, 600), item("b", "Wings", "Mains", null, 650)];
    expect(groupDishes(twins, "menu")).toHaveLength(2);
  });
});

describe("queryMenu", () => {
  it("filters by section and text", () => {
    const { items } = queryMenu(menu, { text: "fri", section: "Sides", sort: "menu" });
    expect(items.map((m) => m.id)).toEqual(["1", "3", "4"]);
  });

  it("sorts by calories and by protein", () => {
    expect(queryMenu(menu, { text: "", section: "all", sort: "calories" }).items[0].id).toBe("5");
    expect(queryMenu(menu, { text: "", section: "all", sort: "protein" }).items[0].id).toBe("2");
  });

  it("lists sections in the order they first appear", () => {
    expect(menuSections(menu)).toEqual([["Sides", 4], ["Burgers", 1]]);
  });
});
