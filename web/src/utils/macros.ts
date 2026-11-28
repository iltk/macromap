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

export const needsCheck = (item: Pick<MenuItem, "source">) =>
  Boolean(item.source?.toLowerCase().includes("needs check"));
