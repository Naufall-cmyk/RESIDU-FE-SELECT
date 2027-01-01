import { useEffect, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV_ITEMS } from "../../config/navigation";
import { useSettings } from "../../context/SettingsContext";
import type { PageId } from "../../types/domain";
import { NavIcon } from "./NavIcon";

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { settings, t, updateSetting } = useSettings();
  const [hovered, setHovered] = useState(false);
  const collapseTimerRef = useRef<number | null>(null);

  const isExpanded =
    mobileOpen ||
    settings.sidebarMode === "expanded" ||
    (settings.sidebarMode === "hover" && hovered);

  function handleMouseEnter() {
    if (collapseTimerRef.current !== null) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    if (settings.sidebarMode === "hover") {
      setHovered(true);
    }
  }

  function handleMouseLeave() {
    if (settings.sidebarMode !== "hover") return;
    // V45 §6.2: brief collapse delay prevents flicker
    collapseTimerRef.current = window.setTimeout(() => {
      setHovered(false);
    }, 160);
  }

  useEffect(() => {
    return () => {
      if (collapseTimerRef.current !== null) {
        window.clearTimeout(collapseTimerRef.current);
      }
    };
  }, []);

  const primaryItems = NAV_ITEMS.filter((i) => i.group !== "system");
  const systemItems = NAV_ITEMS.filter((i) => i.group === "system");

  function handlePinToggle() {
    updateSetting(
      "sidebarMode",
      settings.sidebarMode === "expanded" ? "hover" : "expanded",
    );
  }

  function selectPage(page: PageId) {
    onNavigate(page);
    onCloseMobile();
  }

  return (
    <>
      <div
        className={`mobile-nav-backdrop ${mobileOpen ? "open" : ""}`}
        aria-hidden="true"
        onClick={onCloseMobile}
      />
      <div
        className={`sidebar-slot ${
          settings.sidebarMode === "expanded" ? "pinned-expanded" : ""
        } ${mobileOpen ? "mobile-open" : ""}`}
      >
        <aside
          className={`sidebar ${isExpanded ? "expanded" : ""}`}
          aria-label="Primary navigation"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
            <div className="sidebar-brand">
              <div className="brand-mark" aria-hidden="true">
                RF
              </div>
              <div className="brand-text">
                <span className="brand-name">RESIDU-FE</span>
                <span className="brand-sub">SELECT 2.0</span>
              </div>
            </div>

            <nav className="sidebar-nav" aria-label="Workspace pages">
              {primaryItems.map((item, idx) => {
                const isActive = item.id === activePage;
                const addGroupDivider = idx === 2;
                return (
                  <div key={item.id}>
                    {addGroupDivider && <div className="sidebar-divider" />}
                    <button
                      type="button"
                      className={`sidebar-item ${isActive ? "active" : ""}`}
                      onClick={() => selectPage(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      title={!isExpanded ? t.nav[item.id] : undefined}
                    >
                      <span className="sidebar-icon" aria-hidden="true">
                        <NavIcon pageId={item.id} />
                        {item.accent && (
                          <span
                            className="sidebar-accent-dot"
                            style={{
                              backgroundColor:
                                item.accent === "magenta"
                                  ? "var(--accent-magenta)"
                                  : "var(--accent-orange)",
                            }}
                          />
                        )}
                      </span>
                      <span className="sidebar-label">{t.nav[item.id]}</span>
                    </button>
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="sidebar-footer">
            {systemItems.map((item) => {
              const isActive = item.id === activePage;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`sidebar-item ${isActive ? "active" : ""}`}
                  onClick={() => selectPage(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  title={!isExpanded ? t.nav[item.id] : undefined}
                >
                  <span className="sidebar-icon" aria-hidden="true">
                    <NavIcon pageId={item.id} />
                  </span>
                  <span className="sidebar-label">{t.nav[item.id]}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="sidebar-item"
              onClick={handlePinToggle}
              aria-label={
                settings.sidebarMode === "expanded"
                  ? "Unpin sidebar (auto-collapse)"
                  : "Pin sidebar expanded"
              }
              title={
                settings.sidebarMode === "expanded"
                  ? "Auto-collapse on exit"
                  : "Pin sidebar open"
              }
            >
              <span className="sidebar-icon" aria-hidden="true">
                {settings.sidebarMode === "expanded" ? (
                  <PanelLeftClose size={17} />
                ) : (
                  <PanelLeftOpen size={17} />
                )}
              </span>
              <span className="sidebar-label">
                {settings.sidebarMode === "expanded"
                  ? t.sidebar.unpinRail
                  : t.sidebar.pinOpen}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
