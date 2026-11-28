import { MENU_SORTS, type MenuQuery, type MenuSort } from "../../utils/menuQuery";
import { Icon } from "../ui/icons";
import { ui } from "../ui/styles";

export function MenuToolbar({
  query,
  onChange,
  sections,
  total,
  shown,
  placeholder,
  layout = "stack",
}: {
  query: MenuQuery;
  onChange: (q: MenuQuery) => void;
  sections: [string, number][];
  total: number;
  shown: number;
  placeholder: string;
  layout?: "stack" | "row";
}) {
  const set = (patch: Partial<MenuQuery>) => onChange({ ...query, ...patch });
  // in the narrow map panel the two menus share the width; on the page they size to content
  const selectSize = layout === "row" ? "min-w-0 flex-1 sm:flex-none" : "min-w-0 flex-1";

  return (
    <div className="space-y-2.5">
      <div className={layout === "row" ? "flex flex-col gap-2 sm:flex-row" : "space-y-2.5"}>
      <div className="relative flex-1">
        <Icon name="search" className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-gray-400" />
        <input
          type="search"
          value={query.text}
          onChange={(e) => set({ text: e.target.value })}
          placeholder={placeholder}
          aria-label={placeholder}
          data-shortcut="search"
          className={`${ui.input} pl-8`}
        />
      </div>
      <div className="flex gap-2">
        <select value={query.section} onChange={(e) => set({ section: e.target.value })} aria-label="Menu section" className={`${ui.select} ${selectSize}`}>
          <option value="all">All sections ({total})</option>
          {sections.map(([s, n]) => (
            <option key={s} value={s}>
              {s} ({n})
            </option>
          ))}
        </select>
        <select value={query.sort} onChange={(e) => set({ sort: e.target.value as MenuSort })} aria-label="Sort" className={`${ui.select} ${selectSize}`}>
          {Object.entries(MENU_SORTS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>
      </div>

      <p className="text-sm text-gray-500">
        {shown} of {total} items
      </p>
    </div>
  );
}
