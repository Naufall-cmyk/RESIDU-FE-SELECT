import { useState } from "react";
import {
  Bell,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Menu,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { detectRuntimeEnvironment } from "../../services/backendClient";
import {
  exportCsvByDataClass,
  type CsvExportOutcome,
} from "../../services/csvExport";
import type { PersistedDataClass } from "../../services/persistenceClient";
import type { PageId } from "../../types/domain";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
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
  const { settings, t, toggleTheme, toggleLocale } = useSettings();
  const pageTitle = t.nav[activePage];
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportOutcome, setExportOutcome] = useState<CsvExportOutcome | null>(
    null,
  );
  const runtime = detectRuntimeEnvironment();

  async function handleExport(dataClass: PersistedDataClass) {
    setExporting(true);
    setExportOutcome(null);
    const outcome = await exportCsvByDataClass(dataClass);
    setExportOutcome(outcome);
    setExporting(false);
  }

  return (
    <>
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
              <h1 className="page-title">{pageTitle}</h1>
              <StatusBadge variant="illustrative">{t.topbar.scaffold}</StatusBadge>
            </div>
            <Breadcrumb activePage={activePage} onNavigate={onNavigate} />
          </div>
        </div>

        <div className="topbar-actions">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setExportOutcome(null);
              setExportOpen(true);
            }}
            aria-label={t.topbar.exportCsv}
          >
            <Download size={13} />
            <span className="export-label-text">{t.topbar.exportCsv}</span>
          </Button>

          <button
            type="button"
            className="topbar-search-pill"
            onClick={onOpenSearch}
            aria-label="Open quick workspace search"
          >
            <Search size={13} aria-hidden="true" />
            <span className="search-label-text">{t.topbar.searchPlaceholder}</span>
            <span className="kbd-hint">Ctrl K</span>
          </button>

          <Tooltip
            content={
              settings.theme === "dark"
                ? t.topbar.switchToLight
                : t.topbar.switchToDark
            }
          >
            <Button
              variant="secondary"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                settings.theme === "dark"
                  ? t.topbar.switchToLight
                  : t.topbar.switchToDark
              }
            >
              {settings.theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </Button>
          </Tooltip>

          <Tooltip content={t.topbar.notificationsDisabled}>
            <Button
              variant="secondary"
              size="icon"
              disabled
              aria-label={t.topbar.notificationsDisabled}
            >
              <Bell size={15} />
            </Button>
          </Tooltip>

          <Tooltip content={t.topbar.switchLanguage}>
            <button
              type="button"
              className="avatar-pill"
              onClick={toggleLocale}
              aria-label={t.topbar.switchLanguage}
            >
              {settings.locale.toUpperCase()}
            </button>
          </Tooltip>
        </div>
      </header>

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title={t.exportModal.title}
        subtitle={t.exportModal.subtitle}
      >
        <div className="kv-item" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div>
            <div className="kv-label">{t.exportModal.activeRuntime}</div>
            <div className="kv-value">{runtime.runtimeLabel}</div>
          </div>
          <StatusBadge variant={runtime.isTauriDesktop ? "success" : "warning"} dot>
            {runtime.isTauriDesktop ? t.exportModal.ipcReady : t.exportModal.browserPreview}
          </StatusBadge>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="citation-card">
            <div className="citation-top">
              <span style={{ fontWeight: 600, fontSize: 12.5 }}>
                {t.exportModal.userSampleTitle}
              </span>
              <StatusBadge variant="info">SQLite IPC</StatusBadge>
            </div>
            <div className="citation-meta">{t.exportModal.userSampleDesc}</div>
            <div>
              <Button
                variant="primary"
                size="sm"
                disabled={exporting || !runtime.isTauriDesktop}
                onClick={() => void handleExport("user_sample")}
              >
                <Database size={13} />
                {exporting ? t.exportModal.exporting : t.exportModal.userSampleBtn}
              </Button>
            </div>
          </div>

          <div className="citation-card">
            <div className="citation-top">
              <span style={{ fontWeight: 600, fontSize: 12.5 }}>
                {t.exportModal.literatureTitle}
              </span>
              <StatusBadge variant="info">SQLite IPC</StatusBadge>
            </div>
            <div className="citation-meta">{t.exportModal.literatureDesc}</div>
            <div>
              <Button
                variant="secondary"
                size="sm"
                disabled={exporting || !runtime.isTauriDesktop}
                onClick={() => void handleExport("literature")}
              >
                <Database size={13} />
                {exporting ? t.exportModal.exporting : t.exportModal.literatureBtn}
              </Button>
            </div>
          </div>

          <div className="citation-card">
            <div className="citation-top">
              <span style={{ fontWeight: 600, fontSize: 12.5 }}>
                {t.exportModal.illustrativeTitle}
              </span>
              <StatusBadge variant="illustrative">illustrative</StatusBadge>
            </div>
            <div className="citation-meta">{t.exportModal.illustrativeDesc}</div>
            <div>
              <Button
                variant="secondary"
                size="sm"
                disabled={exporting}
                onClick={() => void handleExport("illustrative")}
              >
                <FileSpreadsheet size={13} />
                {exporting ? t.exportModal.exporting : t.exportModal.illustrativeBtn}
              </Button>
            </div>
          </div>
        </div>

        {exportOutcome && (
          <div
            role={exportOutcome.ok ? "status" : "alert"}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 12px",
              borderRadius: 10,
              fontSize: 12,
              backgroundColor: exportOutcome.ok
                ? "var(--success-tint)"
                : "var(--danger-tint)",
              color: exportOutcome.ok ? "var(--success)" : "var(--danger)",
            }}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>{exportOutcome.message}</span>
          </div>
        )}
      </Modal>
    </>
  );
}
