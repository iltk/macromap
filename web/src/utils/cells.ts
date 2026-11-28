import type { Coordinates } from "../types/venues";

/**
 * The map is cut into square lat/lng cells and pins are fetched one cell at a time (GET /api/pins/{x}/{y}),
 * so the browser only downloads what's on screen. Must match MapPins.CELL_DEGREES in the API.
 */
export const CELL_DEGREES = 0.5;
/** Past this many cells on screen the map shows per-area counts instead of pins. */
export const MAX_CELLS = 24;

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

const clampLat = (v: number) => Math.max(-85, Math.min(85, v));
const clampLng = (v: number) => Math.max(-180, Math.min(179.999, v));

function range(b: Bounds) {
  const x0 = Math.floor(clampLng(b.west) / CELL_DEGREES);
  const x1 = Math.floor(clampLng(b.east) / CELL_DEGREES);
  const y0 = Math.floor(clampLat(b.south) / CELL_DEGREES);
  const y1 = Math.floor(clampLat(b.north) / CELL_DEGREES);
  return { x0, x1, y0, y1, count: (x1 - x0 + 1) * (y1 - y0 + 1) };
}

export const cellKey = (x: number, y: number) => `${x}/${y}`;

export function cellCount(b: Bounds): number {
  return range(b).count;
}

/** Keys of every cell touching the box ("x/y"), or [] when that would be more than `max`. */
export function cellsInBounds(b: Bounds, max = MAX_CELLS): string[] {
  const { x0, x1, y0, y1, count } = range(b);
  if (count > max) return [];
  const keys: string[] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) keys.push(cellKey(x, y));
  return keys;
}

/** Cells within roughly `meters` of a point. */
export function cellsAround(c: Coordinates, meters: number): string[] {
  const dLat = meters / 111_320;
  const dLng = meters / (111_320 * Math.max(0.1, Math.cos((c.lat * Math.PI) / 180)));
  return cellsInBounds({ west: c.lng - dLng, south: c.lat - dLat, east: c.lng + dLng, north: c.lat + dLat }, Infinity);
}
