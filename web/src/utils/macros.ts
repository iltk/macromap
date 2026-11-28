import type { MenuItem } from "../types/venues";

/** CSS colours for each macro (theme-aware via CSS variables). */
export const MACRO_COLORS = {
  protein: "var(--color-protein)",
  carbs: "var(--color-carbs)",
  fat: "var(--color-fat)",
} as const;

/** Grams of protein per 100 kcal (a quick "protein density" score). */
export function proteinDensity(item: Pick<MenuItem, "protein" | "calories">): number | null {
  if (!item.calories || item.protein == null) return null;
  return (item.protein / item.calories) * 100;
}

/** "Large · 250 g", or null when the item has neither. */
export function servingLabel(item: Pick<MenuItem, "size" | "servingG">): string | null {
  const parts = [item.size, item.servingG != null ? `${item.servingG} g` : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
