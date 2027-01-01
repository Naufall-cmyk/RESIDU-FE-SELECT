import { Monitor, Moon, RotateCcw, Server, Sun } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import {
  detectRuntimeEnvironment,
  PLANNED_RUST_CONTRACTS,
} from "../services/backendClient";
import type { Locale, MotionPreference, SidebarMode, ThemeMode } from "../types/domain";
import { Button } from "../components/ui/Button";
import { StatusBadge } from "../components/ui/StatusBadge";

export default function SettingsPage() {
  const {
    settings,
    t,
    updateSetting,
    resetSettings,
    prefersReducedMotion,
    effectiveReducedMotion,
  } = useSettings();
  const runtime = detectRuntimeEnvironment();

  return (
    <div className="page-stack page-enter">
      <div className="grid-2col">
        {/* Appearance & Motion */}
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">{t.settings.appearanceTitle}</h2>
              <p className="card-subtitle">
                {t.settings.appearanceSubtitle}
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={resetSettings}>
              <RotateCcw size={13} />
              {t.settings.reset}
            </Button>
          </div>

          <div className="field">
            <span className="field-label">{t.settings.colorTheme}</span>
            <div className="pill-group" role="group" aria-label={t.settings.colorTheme}>
              {(
                [
                  { id: "dark", label: t.settings.dark, icon: <Moon size={13} /> },
                  { id: "light", label: t.settings.light, icon: <Sun size={13} /> },
                ] as { id: ThemeMode; label: string; icon: React.ReactNode }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="pill-btn"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                  aria-pressed={settings.theme === opt.id}
                  onClick={() => updateSetting("theme", opt.id)}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">
              {t.settings.motionPreference}
              <span className="field-unit">
                OS: {prefersReducedMotion ? "reduce" : "no-preference"}
              </span>
            </span>
            <div className="pill-group" role="group" aria-label={t.settings.motionPreference}>
              {(
                [
                  { id: "system", label: t.settings.system },
                  { id: "reduced", label: t.settings.reduced },
                  { id: "full", label: t.settings.full },
                ] as { id: MotionPreference; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="pill-btn"
                  aria-pressed={settings.motion === opt.id}
                  onClick={() => updateSetting("motion", opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="field-hint">
              {effectiveReducedMotion
                ? t.settings.motionActiveReduced
                : t.settings.motionActiveFull}
            </span>
          </div>

          <div className="field">
            <span className="field-label">{t.settings.sidebarBehavior}</span>
            <div className="pill-group" role="group" aria-label={t.settings.sidebarBehavior}>
              {(
                [
                  { id: "hover", label: t.settings.sidebarHover },
                  { id: "expanded", label: t.settings.sidebarExpanded },
                  { id: "collapsed", label: t.settings.sidebarCollapsed },
                ] as { id: SidebarMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="pill-btn"
                  aria-pressed={settings.sidebarMode === opt.id}
                  onClick={() => updateSetting("sidebarMode", opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Workspace Preferences */}
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">{t.settings.workspacePrefsTitle}</h2>
              <p className="card-subtitle">
                {t.settings.workspacePrefsSubtitle}
              </p>
            </div>
            <Monitor size={16} style={{ color: "var(--text-muted)" }} aria-hidden="true" />
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 12,
              backgroundColor: "var(--surface-2)",
              cursor: "pointer",
            }}
          >
            <div>
              <div style={{ fontWeight: 500, fontSize: 12.5 }}>
                {t.settings.compactTables}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                {t.settings.compactTablesDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.compactTables}
              onChange={(e) => updateSetting("compactTables", e.target.checked)}
            />
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 12,
              backgroundColor: "var(--surface-2)",
              cursor: "pointer",
            }}
          >
            <div>
              <div style={{ fontWeight: 500, fontSize: 12.5 }}>
                {t.settings.showIllustrativeBanners}
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                {t.settings.showIllustrativeBannersDesc}
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showIllustrativeBanners}
              onChange={(e) =>
                updateSetting("showIllustrativeBanners", e.target.checked)
              }
            />
          </label>

          <div className="field">
            <span className="field-label">{t.settings.unitPreset}</span>
            <select
              className="select"
              value={settings.unitDisplayPreset}
              onChange={(e) =>
                updateSetting(
                  "unitDisplayPreset",
                  e.target.value as "metric-si" | "metallurgical",
                )
              }
            >
              <option value="metric-si">Metric SI Labels (kg/m³, wt%, K/°C)</option>
              <option value="metallurgical">Metallurgical Labels (t/h, %, °C)</option>
            </select>
            <span className="field-hint">{t.settings.unitPresetHint}</span>
          </div>

          <div className="field">
            <span className="field-label">{t.settings.interfaceLocale}</span>
            <div className="pill-group" role="group" aria-label={t.settings.interfaceLocale}>
              {(
                [
                  { id: "en", label: "EN — English" },
                  { id: "id", label: "ID — Bahasa Indonesia" },
                ] as { id: Locale; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="pill-btn"
                  aria-pressed={settings.locale === opt.id}
                  onClick={() => updateSetting("locale", opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="field-hint">{t.settings.interfaceLocaleHint}</span>
          </div>
        </section>
      </div>

      {/* Runtime & Backend IPC Status */}
      <section className="card page-stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">{t.settings.runtimeTitle}</h2>
            <p className="card-subtitle">{t.settings.runtimeSubtitle}</p>
          </div>
          <Server size={16} style={{ color: "var(--text-muted)" }} aria-hidden="true" />
        </div>

        <div className="kv-grid">
          <div className="kv-item">
            <div className="kv-label">{t.settings.runtimeEnv}</div>
            <div className="kv-value">{runtime.runtimeLabel}</div>
          </div>
          <div className="kv-item">
            <div className="kv-label">{t.settings.engineStatus}</div>
            <div className="kv-value" style={{ color: "var(--warning)" }}>
              {runtime.engineVersion}
            </div>
          </div>
        </div>

        <div className="table-scroll">
          <table className={`data-table ${settings.compactTables ? "compact" : ""}`}>
            <thead>
              <tr>
                <th>{t.settings.colCommand}</th>
                <th>{t.settings.colModule}</th>
                <th>{t.settings.colResponsibility}</th>
                <th>{t.settings.colTarget}</th>
              </tr>
            </thead>
            <tbody>
              {PLANNED_RUST_CONTRACTS.map((entry) => (
                <tr key={entry.command}>
                  <td className="mono" style={{ fontSize: 11.5, color: "var(--accent-orange)" }}>
                    {entry.command}
                  </td>
                  <td>
                    <StatusBadge variant="neutral">{entry.module}</StatusBadge>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {entry.purpose}
                  </td>
                  <td>
                    <StatusBadge variant="info">{entry.phase}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
