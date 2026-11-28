import { useSyncExternalStore } from "react";
import { createPersistentStore, readJson } from "../utils/storage";
import type { ItemRef } from "./compare";

export interface OrderLine {
  item: ItemRef;
  qty: number;
}

export interface SavedOrder {
  id: string;
  name: string;
  items: OrderLine[];
  createdAt: string;
}

interface OrderState {
  /** The order being built. */
  plan: OrderLine[];
  /** Named orders to rebuild in one tap ("My usual at A&W"). */
  savedOrders: SavedOrder[];
}

const KEY = "macromap.order.v1";
const EMPTY: OrderState = { plan: [], savedOrders: [] };

// keep the order and saved orders from the old tracker store, which held them before
function initialState(): OrderState {
  const old = readJson<Partial<OrderState> | null>("macromap.tracker.v1", null);
  return { plan: old?.plan ?? [], savedOrders: old?.savedOrders ?? [] };
}

const store = createPersistentStore<OrderState>(KEY, readJson<OrderState | null>(KEY, null) ? EMPTY : initialState());
store.set((s) => ({ ...EMPTY, ...s }));

export const useOrder = () => useSyncExternalStore(store.subscribe, store.get, store.get);

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export function addToPlan(item: ItemRef) {
  store.set((s) => {
    const found = s.plan.find((p) => p.item.id === item.id);
    return {
      ...s,
      plan: found ? s.plan.map((p) => (p.item.id === item.id ? { ...p, qty: p.qty + 1 } : p)) : [...s.plan, { item, qty: 1 }],
    };
  });
}

export const setPlanQty = (id: string, qty: number) =>
  store.set((s) => ({
    ...s,
    plan: qty <= 0 ? s.plan.filter((p) => p.item.id !== id) : s.plan.map((p) => (p.item.id === id ? { ...p, qty } : p)),
  }));

export const clearPlan = () => store.set((s) => ({ ...s, plan: [] }));

export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  count: number;
}

export function totalsOf(lines: OrderLine[]): Totals {
  return lines.reduce(
    (t, { item, qty }) => ({
      calories: t.calories + (item.calories ?? 0) * qty,
      protein: t.protein + (item.protein ?? 0) * qty,
      carbs: t.carbs + (item.carbs ?? 0) * qty,
      fat: t.fat + (item.fat ?? 0) * qty,
      count: t.count + qty,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, count: 0 },
  );
}

/** Saves the current plan under a name; returns the saved order. */
export function saveOrder(name: string): SavedOrder | null {
  let saved: SavedOrder | null = null;
  store.set((s) => {
    if (!s.plan.length) return s;
    saved = { id: newId(), name: name.trim() || "My order", items: s.plan.map((p) => ({ ...p })), createdAt: new Date().toISOString() };
    return { ...s, savedOrders: [saved, ...s.savedOrders] };
  });
  return saved;
}

/** Replaces the plan with a saved order, to tweak it in the builder. */
export const loadOrderIntoPlan = (order: SavedOrder) => store.set((s) => ({ ...s, plan: order.items.map((p) => ({ ...p })) }));

export const deleteSavedOrder = (id: string) => store.set((s) => ({ ...s, savedOrders: s.savedOrders.filter((o) => o.id !== id) }));

/** Current state, for undo snapshots. */
export const orderSnapshot = () => store.get();
export const restoreOrder = (snapshot: OrderState) => store.set(snapshot);
