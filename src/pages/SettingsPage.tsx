import { Monitor, Moon, RotateCcw, Server, Sun } from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import {
  detectRuntimeEnvironment,
  PLANNED_RUST_CONTRACTS,
} from "../services/backendClient";
import type { MotionPreference, SidebarMode, ThemeMode } from "../types/domain";
import { Button } from "../components/ui/Button";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tooltip } from "../components/ui/Tooltip";

export default function SettingsPage() {
  const {
    settings,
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
              <h2 className="card-title">Appearance & Motion</h2>
              <p className="card-subtitle">
                Persisted locally. Dark charcoal is the default initial theme.
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={resetSettings}>
              <RotateCcw size={13} />
              Reset
            </Button>
          </div>

          <div className="field">
            <span className="field-label">Color Theme</span>
            <div className="pill-group" role="group" aria-label="Theme selection">
              {(
                [
                  { id: "dark", label: "Dark", icon: <Moon size={13} /> },
                  { id: "light", label: "Light", icon: <Sun size={13} /> },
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
              Motion Preference
              <span className="field-unit">
                OS: {prefersReducedMotion ? "reduce" : "no-preference"}
              </span>
            </span>
            <div className="pill-group" role="group" aria-label="Motion preference">
              {(
                [
                  { id: "system", label: "System" },
                  { id: "reduced", label: "Reduced" },
                  { id: "full", label: "Full" },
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
              Active state: {effectiveReducedMotion ? "Reduced motion active" : "Smooth V45 transitions active"}.
            </span>
          </div>

          <div className="field">
            <span className="field-label">Sidebar Behavior</span>
            <div className="pill-group" role="group" aria-label="Sidebar behavior">
              {(
                [
                  { id: "hover", label: "Hover Expand" },
                  { id: "expanded", label: "Pinned Open" },
                  { id: "collapsed", label: "Collapsed Only" },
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
              <h2 className="card-title">Workspace Display Preferences</h2>
              <p className="card-subtitle">
                UI formatting only — unit conversion executes in Rust backend.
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
                Compact Data Tables
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                Tighter row padding for dense industrial datasets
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
                Show Illustrative Data Banners
              </div>
              <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                Keep honesty notices visible on scaffold placeholder pages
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
            <span className="field-label">Unit Display Label Preset</span>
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
            <span className="field-hint">
              Display preference only; does not convert numerical values client-side.
            </span>
          </div>

          <div className="field">
            <span className="field-label">Interface Locale</span>
            <div style={{ display: "flex", gap: 8 }}>
              <StatusBadge variant="magenta">EN — Active</StatusBadge>
              <Tooltip content="Coming in next phase — localization bundle pending">
                <span className="badge badge-neutral" style={{ opacity: 0.55 }}>
                  ID — Next phase
                </span>
              </Tooltip>
            </div>
          </div>
        </section>
      </div>

      {/* Runtime & Backend IPC Status */}
      <section className="card page-stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="card-title">Runtime & Rust Backend Boundary</h2>
            <p className="card-subtitle">
              Verifies execution context and planned Tauri v2 IPC command surface.
            </p>
          </div>
          <Server size={16} style={{ color: "var(--text-muted)" }} aria-hidden="true" />
        </div>

        <div className="kv-grid">
          <div className="kv-item">
            <div className="kv-label">Runtime Environment</div>
            <div className="kv-value">{runtime.runtimeLabel}</div>
          </div>
          <div className="kv-item">
            <div className="kv-label">Scientific Engine Status</div>
            <div className="kv-value" style={{ color: "var(--warning)" }}>
              {runtime.engineVersion}
            </div>
          </div>
        </div>

        <div className="table-scroll">
          <table className={`data-table ${settings.compactTables ? "compact" : ""}`}>
            <thead>
              <tr>
                <th>Planned Rust Command</th>
                <th>Module</th>
                <th>Responsibility</th>
                <th>Target</th>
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
