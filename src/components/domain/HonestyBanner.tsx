import { Info } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { StatusBadge } from "../ui/StatusBadge";

export function HonestyBanner({ message }: { message?: string }) {
  const { settings, t } = useSettings();
  if (!settings.showIllustrativeBanners) return null;

  return (
    <div className="honesty-strip" role="note">
      <div className="honesty-strip-text">
        <Info size={14} style={{ color: "var(--illustrative)", flexShrink: 0 }} aria-hidden="true" />
        <span>
          <strong>{t.common.illustrativeMode}</strong>{" "}
          {message ?? t.common.defaultHonestyMsg}
        </span>
      </div>
      <StatusBadge variant="illustrative">{t.common.noFrontendScience}</StatusBadge>
    </div>
  );
}
