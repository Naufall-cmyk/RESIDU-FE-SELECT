import { useEffect, useState, type ReactNode } from "react";
import type { PageId } from "../../types/domain";
import { QuickSearchModal } from "../domain/QuickSearchModal";
import { FloatingDock } from "./FloatingDock";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface AppShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}

export function AppShell({ activePage, onNavigate, children }: AppShellProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="app-shell">
      <a href="#workspace-main" className="sr-only">
        Skip to main workspace content
      </a>

      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <main className="workspace-panel">
        <Topbar
          activePage={activePage}
          onNavigate={onNavigate}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <div id="workspace-main" className="workspace-scroll" tabIndex={-1}>
          {children}
        </div>

        <FloatingDock activePage={activePage} onNavigate={onNavigate} />
      </main>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
