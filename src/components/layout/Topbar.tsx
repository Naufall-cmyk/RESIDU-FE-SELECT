import {
  Bell,
  Download,
  Menu,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { PAGE_META_MAP } from "../../config/navigation";
import { useSettings } from "../../context/SettingsContext";
import type { PageId } from "../../types/domain";
import { Button } from "../ui/Button";
import { StatusBadge } from "../ui/StatusBadge";
import { Tooltip } from "../ui/Tooltip";
import { Breadcrumb } from "./Breadcrumb";
import { NavIcon } from "./NavIcon";

interface TopbarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenSearch: () => void;
  onOpenMobileNav: () => void;
}

export function Topbar({
  activePage,
  onNavigate,
  onOpenSearch,
  onOpenMobileNav,
}: TopbarProps) {
  const { settings, toggleTheme } = useSettings();
  const pageMeta = PAGE_META_MAP[activePage];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Button
          variant="ghost"
          size="icon"
          className="mobile-menu-btn"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </Button>

        <div className="page-icon-pill" aria-hidden="true">
          <NavIcon pageId={activePage} size={16} />
        </div>

        <div className="topbar-heading-group">
          <div className="topbar-title-row">
            <h1 className="page-title">{pageMeta.label}</h1>
            <StatusBadge variant="illustrative">Scaffold</StatusBadge>
          </div>
          <Breadcrumb activePage={activePage} onNavigate={onNavigate} />
        </div>
      </div>

      <div className="topbar-actions">
        <Tooltip content="Coming in next phase — requires Rust export_provenance_bundle">
          <Button variant="secondary" size="sm" disabled aria-label="Export CSV (coming in next phase)">
            <Download size={13} />
            <span className="export-label-text">Export CSV</span>
          </Button>
        </Tooltip>

        <button
          type="button"
          className="topbar-search-pill"
          onClick={onOpenSearch}
          aria-label="Open quick workspace search"
        >
          <Search size={13} aria-hidden="true" />
          <span className="search-label-text">Search…</span>
          <span className="kbd-hint">Ctrl K</span>
        </button>

        <Tooltip
          content={
            settings.theme === "dark"
              ? "Switch to Light theme"
              : "Switch to Dark theme"
          }
        >
          <Button
            variant="secondary"
            size="icon"
            onClick={toggleTheme}
            aria-label={
              settings.theme === "dark"
                ? "Switch to light theme"
                : "Switch to dark theme"
            }
          >
            {settings.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </Button>
        </Tooltip>

        <Tooltip content="No live notifications — Rust event bus coming in next phase">
          <Button
            variant="secondary"
            size="icon"
            disabled
            aria-label="Notifications (coming in next phase)"
          >
            <Bell size={15} />
          </Button>
        </Tooltip>

        <Tooltip content="Workspace Settings">
          <button
            type="button"
            className="avatar-pill"
            onClick={() => onNavigate("settings")}
            aria-label="Open workspace settings"
          >
            EN
          </button>
        </Tooltip>
      </div>
    </header>
  );
}
