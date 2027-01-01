import { NAV_ITEMS } from "../../config/navigation";
import { useSettings } from "../../context/SettingsContext";
import type { PageId } from "../../types/domain";
import { Tooltip } from "../ui/Tooltip";
import { NavIcon } from "./NavIcon";

export function FloatingDock({
  activePage,
  onNavigate,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}) {
  const { t } = useSettings();
  const mainItems = NAV_ITEMS.filter((i) => i.group !== "system");
  const settingsItem = NAV_ITEMS.find((i) => i.id === "settings");

  return (
    <div className="floating-dock-wrap">
      <nav className="floating-dock" aria-label="Quick module dock">
        {mainItems.map((item) => {
          const isActive = item.id === activePage;
          return (
            <Tooltip key={item.id} content={t.nav[item.id]}>
              <button
                type="button"
                className={`dock-btn ${isActive ? "active" : ""}`}
                onClick={() => onNavigate(item.id)}
                aria-label={t.nav[item.id]}
                aria-current={isActive ? "page" : undefined}
              >
                <NavIcon pageId={item.id} size={17} />
              </button>
            </Tooltip>
          );
        })}
        {settingsItem && (
          <>
            <span className="dock-sep" aria-hidden="true" />
            <Tooltip content={t.nav.settings}>
              <button
                type="button"
                className={`dock-btn ${activePage === "settings" ? "active" : ""}`}
                onClick={() => onNavigate("settings")}
                aria-label={t.nav.settings}
                aria-current={activePage === "settings" ? "page" : undefined}
              >
                <NavIcon pageId="settings" size={17} />
              </button>
            </Tooltip>
          </>
        )}
      </nav>
    </div>
  );
}
