import { useEffect } from "react";
import { Link } from "react-router";
import { SiteHeader } from "../components/layout/SiteHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { ui } from "../components/ui/styles";

export function NotFoundPage() {
  useEffect(() => {
    document.title = "Page not found · MacroMap";
  }, []);
  return (
    <div className="min-h-dvh bg-page">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 pt-12 sm:px-5">
        <div className="rounded-xl border border-gray-200 bg-white">
          <EmptyState
            art="plate"
            title="This page doesn't exist"
            text="The link may be old, or the restaurant may have left MacroMap."
            action={
              <Link to="/" className={ui.btn}>
                Go to the map
              </Link>
            }
          />
        </div>
      </main>
    </div>
  );
}
