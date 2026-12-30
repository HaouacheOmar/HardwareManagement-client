import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { cn } from "@/lib/format";
import { LoadingBlock } from "@/components/ui/EmptyState";

const COLLAPSE_STORAGE_KEY = "sofinance.sidebar.collapsed";

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const location = useLocation();

  useEffect(() => {
    try {
      localStorage.setItem(
        COLLAPSE_STORAGE_KEY,
        sidebarCollapsed ? "1" : "0",
      );
    } catch {
      // stockage indisponible : l'état reste en mémoire
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  const isMobileViewport = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 1024px)").matches;

  const handleMenuClick = () => {
    if (isMobileViewport()) {
      setSidebarOpen(true);
      return;
    }
    setSidebarCollapsed((value) => !value);
  };

  return (
    <div
      className={cn("app-shell", sidebarCollapsed && "app-shell--collapsed")}
    >
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />
      {sidebarOpen && (
        <div
          className="app-overlay"
          role="presentation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="app-main">
        <Topbar collapsed={sidebarCollapsed} onMenuClick={handleMenuClick} />
        <main className="app-content">
          <Suspense fallback={<LoadingBlock rows={5} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
