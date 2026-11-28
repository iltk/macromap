import type { MenuItem } from "../../types/venues";

/** Size buttons for a dish that comes in sizes. */
export function SizePicker({
  variants,
  value,
  onChange,
  className = "",
}: {
  variants: MenuItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Size" className={`flex flex-wrap gap-1 ${className}`}>
      {variants.map((v) => (
        <button
          key={v.id}
          type="button"
          role="radio"
          aria-checked={v.id === value}
          onClick={() => onChange(v.id)}
          className={`rounded-md border px-2 py-0.5 text-xs ${
            v.id === value ? "border-gray-900 bg-gray-900 font-medium text-white" : "border-gray-300 text-gray-700 hover:border-gray-500"
          }`}
        >
          {v.size}
        </button>
      ))}
    </div>
  );
}

/** Marks whole pizzas, platters and family packs, whose numbers cover more than one person. */
export function ShareBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block self-start rounded bg-warn-soft px-1.5 py-0.5 text-xs font-medium text-warn-ink ${className}`}
      title="A whole pizza, platter or family pack: the numbers are for all of it, not one person's share."
    >
      For sharing
    </span>
  );
}
