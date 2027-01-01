import { ChevronRight } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import type { PageId } from "../../types/domain";

export function Breadcrumb({
  activePage,
  onNavigate,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}) {
  const { t } = useSettings();
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <button
        type="button"
        className="breadcrumb-btn"
        onClick={() => onNavigate("overview")}
      >
        RESIDU-FE 2.0
      </button>
      <ChevronRight size={11} aria-hidden="true" />
      <span className="breadcrumb-current">{t.nav[activePage]}</span>
    </nav>
  );
}
