import type { MenuItem } from "../types/venues";
import { proteinDensity } from "./macros";

export type MenuSort = "menu" | "calories" | "protein" | "density";

export const MENU_SORTS: Record<MenuSort, string> = {
  menu: "Menu order",
  calories: "Fewest calories",
  protein: "Most protein",
  density: "Most protein per calorie",
};

export interface MenuQuery {
  text: string;
  section: string; // "all" or a menu category
  sort: MenuSort;
}

export const DEFAULT_QUERY: MenuQuery = { text: "", section: "all", sort: "menu" };

export const sectionOf = (m: MenuItem) => m.menuCategory ?? "Other";

/** Sections in the order they first appear on the menu, with item counts. */
export function menuSections(menu: MenuItem[]): [string, number][] {
  const seen = new Map<string, number>();
  for (const m of menu) seen.set(sectionOf(m), (seen.get(sectionOf(m)) ?? 0) + 1);
  return [...seen.entries()];
}

/** Filters a menu by section and text, then sorts it. */
export function queryMenu(menu: MenuItem[], q: MenuQuery) {
  const needle = q.text.trim().toLowerCase();
  const list = menu.filter((m) => {
    if (q.section !== "all" && sectionOf(m) !== q.section) return false;
    return !needle || m.name.toLowerCase().includes(needle);
  });

  const by = (f: (m: MenuItem) => number | null, dir: 1 | -1) =>
    [...list].sort((a, b) => {
      const av = f(a);
      const bv = f(b);
      if (av == null) return 1;
      if (bv == null) return -1;
      return (av - bv) * dir;
    });

  const items =
    q.sort === "calories"
      ? by((m) => m.calories, 1)
      : q.sort === "protein"
        ? by((m) => m.protein, -1)
        : q.sort === "density"
          ? by(proteinDensity, -1)
          : list;

  return { items };
}

/** One dish and its sizes ("Fries": Small, Medium, Large), in menu order. */
export interface Dish {
  key: string;
  variants: MenuItem[];
}

/**
 * Groups the sizes of each dish (same name and section), at the place of its first size, even when the
 * guide lists them apart. Items without a size, or a list sorted by numbers, stay one per row.
 */
export function groupDishes(items: MenuItem[], sort: MenuSort): Dish[] {
  const dishes: Dish[] = [];
  const bySizedName = new Map<string, Dish>();
  for (const m of items) {
    const key = `${sectionOf(m)}\u0000${m.name}`;
    const dish = sort === "menu" && m.size ? bySizedName.get(key) : undefined;
    if (dish) {
      dish.variants.push(m);
    } else {
      const d = { key: m.id, variants: [m] };
      dishes.push(d);
      if (sort === "menu" && m.size) bySizedName.set(key, d);
    }
  }
  return dishes;
}
