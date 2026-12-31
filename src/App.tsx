import { lazy, Suspense, useCallback, useState } from "react";
import { AppShell } from "./components/layout/AppShell";
import { LoadingState } from "./components/ui/States";
import { SettingsProvider } from "./context/SettingsContext";
import type { PageId } from "./types/domain";

// Lazy-loaded pages for crisp bundle splitting
const OverviewPage = lazy(() => import("./pages/OverviewPage"));
const MaterialAnalysisPage = lazy(() => import("./pages/MaterialAnalysisPage"));
const DecisionSupportPage = lazy(() => import("./pages/DecisionSupportPage"));
const Plant3DPage = lazy(() => import("./pages/Plant3DPage"));
const ScenarioLabPage = lazy(() => import("./pages/ScenarioLabPage"));
const LiteratureCenterPage = lazy(() => import("./pages/LiteratureCenterPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

export default function App() {
  const [activePage, setActivePage] = useState<PageId>("overview");

  const handleNavigate = useCallback((page: PageId) => {
    setActivePage(page);
    const scroller = document.getElementById("workspace-main");
    if (scroller) scroller.scrollTop = 0;
  }, []);

  return (
    <SettingsProvider>
      <AppShell activePage={activePage} onNavigate={handleNavigate}>
        <Suspense fallback={<LoadingState label="Loading module…" rows={4} />}>
          {activePage === "overview" && (
            <OverviewPage onNavigate={handleNavigate} />
          )}
          {activePage === "materials" && <MaterialAnalysisPage />}
          {activePage === "decision" && <DecisionSupportPage />}
          {activePage === "plant3d" && <Plant3DPage />}
          {activePage === "scenarios" && <ScenarioLabPage />}
          {activePage === "literature" && <LiteratureCenterPage />}
          {activePage === "settings" && <SettingsPage />}
        </Suspense>
      </AppShell>
    </SettingsProvider>
  );
}
