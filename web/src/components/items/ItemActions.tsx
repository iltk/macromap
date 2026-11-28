import { addToPlan, useOrder } from "../../stores/order";
import { notify } from "../../stores/notify";
import { toggleCompare, useCompare, type ItemRef } from "../../stores/compare";
import { Icon } from "../ui/icons";

export function ItemActions({ item, iconOnly = false }: { item: ItemRef; iconOnly?: boolean }) {
  const { plan } = useOrder();
  const { compare } = useCompare();
  const inOrder = plan.find((p) => p.item.id === item.id)?.qty ?? 0;
  const comparing = compare.some((c) => c.id === item.id);
  const base = "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium";

  return (
    <span className="inline-flex shrink-0 gap-1">
      <button
        type="button"
        onClick={() => {
          addToPlan(item);
          notify(`Added ${item.name} to your order`);
        }}
        title={inOrder ? `In your order (×${inOrder}). Add another` : "Add to your order"}
        aria-label={`Add ${item.name} to your order`}
        className={`${base} ${inOrder ? "bg-accent-soft text-accent-ink" : "font-semibold text-accent-ink hover:bg-accent-soft"}`}
      >
        <Icon name={inOrder ? "check" : "add"} className="h-3.5 w-3.5" />
        <span className={iconOnly ? "sr-only" : ""}>{inOrder ? `In order${inOrder > 1 ? ` ×${inOrder}` : ""}` : "Add"}</span>
        {iconOnly && inOrder > 1 && <span className="tabular-nums">{inOrder}</span>}
      </button>
      <button
        type="button"
        onClick={() => toggleCompare(item)}
        aria-pressed={comparing}
        title={comparing ? "Remove from comparison" : "Compare with another item"}
        aria-label={`${comparing ? "Stop comparing" : "Compare"} ${item.name}`}
        className={`${base} ${comparing ? "bg-accent-soft text-accent-ink" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"}`}
      >
        <Icon name="compare" className="h-3.5 w-3.5" />
        <span className={iconOnly ? "sr-only" : ""}>Compare</span>
      </button>
    </span>
  );
}
