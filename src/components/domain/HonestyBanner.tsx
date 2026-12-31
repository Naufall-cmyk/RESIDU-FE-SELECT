import { Info } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { StatusBadge } from "../ui/StatusBadge";

export function HonestyBanner({
  message = "Placeholder values shown below are illustrative for layout verification only — never measured or simulated results. All scientific rules and decisions execute in the Rust backend.",
}: {
  message?: string;
}) {
  const { settings } = useSettings();
  if (!settings.showIllustrativeBanners) return null;

  return (
    <div className="honesty-strip" role="note">
      <div className="honesty-strip-text">
        <Info size={14} style={{ color: "var(--illustrative)", flexShrink: 0 }} aria-hidden="true" />
        <span>
          <strong>Illustrative mode:</strong> {message}
        </span>
      </div>
      <StatusBadge variant="illustrative">No Frontend Science</StatusBadge>
    </div>
  );
}
