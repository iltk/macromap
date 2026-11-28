import { Link, NavLink } from "react-router";
import { useCompare } from "../../stores/compare";
import { setThemePref, useResolvedTheme } from "../../stores/theme";
import { openSheet } from "../../stores/ui";
import { Icon } from "../ui/icons";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="MacroMap home">
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
        <rect width="24" height="24" rx="5" fill="var(--color-accent)" />
        <path fill="var(--color-white)" d="M6 17V7h2.4l3.6 5.6L15.6 7H18v10h-2.3v-6.1L12 16.5l-3.7-5.6V17z" />
      </svg>
      <span className="hidden text-[17px] font-bold tracking-tight text-gray-900 min-[420px]:inline">MacroMap</span>
    </Link>
  );
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2 py-1.5 text-sm sm:px-2.5 ${
    isActive ? "bg-gray-100 font-semibold text-gray-900" : "text-gray-600 hover:text-gray-900"
  }`;

export function SiteHeader({ fullWidth = false }: { fullWidth?: boolean }) {
  const { compare } = useCompare();
  const theme = useResolvedTheme();

  return (
    <header className="sticky top-0 z-40 shrink-0 border-b border-gray-200 bg-white">
      <div className={`mx-auto flex h-14 items-center gap-3 px-3 sm:px-5 ${fullWidth ? "" : "max-w-5xl"}`}>
        <Logo />
        <nav className="flex items-center gap-0.5 sm:ml-2 sm:gap-1" aria-label="Main">
          <NavLink to="/" end className={navCls}>
            Map
          </NavLink>
          <NavLink to="/restaurants" className={navCls}>
            Menus
          </NavLink>
          <NavLink to="/build" className={navCls}>
            Build
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {compare.length > 0 && (
            <button type="button" onClick={() => openSheet("compare")} className="hidden h-9 items-center gap-1.5 rounded-md px-2.5 text-sm text-gray-700 hover:bg-gray-100 sm:inline-flex">
              <Icon name="compare" className="h-4 w-4" />
              Compare {compare.length}/2
            </button>
          )}
          <button
            type="button"
            onClick={() => setThemePref(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
