import { useMemo, useState } from "react";
import { Play, SlidersHorizontal } from "lucide-react";
import {
  ILLUSTRATIVE_SCENARIOS,
  SCENARIO_BAR_CHART_ILLUSTRATIVE,
} from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import type { ScenarioRecord } from "../types/domain";
import { BarChart } from "../components/charts/BarChart";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { Button } from "../components/ui/Button";
import { DataTable, type TableColumn } from "../components/ui/DataTable";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tabs, type TabItem } from "../components/ui/Tabs";
import { Tooltip } from "../components/ui/Tooltip";

type ScenarioTab = "matrix" | "envelope" | "states";
type PreviewMode = "illustrative" | "empty" | "loading" | "error";

export default function ScenarioLabPage() {
  const { settings } = useSettings();
  const [activeTab, setActiveTab] = useState<ScenarioTab>("matrix");
  const [previewState, setPreviewState] = useState<PreviewMode>("illustrative");

  const tabs: TabItem<ScenarioTab>[] = [
    {
      id: "matrix",
      label: "Scenario Matrix",
      count: ILLUSTRATIVE_SCENARIOS.length,
    },
    { id: "envelope", label: "Comparison Chart Slot" },
    { id: "states", label: "UI State Previews" },
  ];

  const columns = useMemo<TableColumn<ScenarioRecord>[]>(
    () => [
      {
        key: "code",
        label: "Code",
        sortable: true,
        sortValue: (r) => r.code,
        render: (r) => (
          <span className="mono" style={{ color: "var(--accent-orange)", fontWeight: 600 }}>
            {r.code}
          </span>
        ),
      },
      {
        key: "name",
        label: "Scenario Slot",
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div style={{ fontWeight: 500 }}>{r.name}</div>
            <div className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
              Feed: {r.feedReference} · Route: {r.pathwaySlot}
            </div>
          </div>
        ),
      },
      {
        key: "sl",
        label: "S/L Ratio",
        render: (r) => (
          <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
            {r.solidLiquidRatio}
          </span>
        ),
      },
      {
        key: "temp",
        label: "Temp Target",
        render: (r) => (
          <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
            {r.temperatureTarget}
          </span>
        ),
      },
      {
        key: "status",
        label: "Backend Run",
        render: (r) => (
          <StatusBadge
            variant={r.backendRunStatus === "queued-phase-2" ? "info" : "neutral"}
          >
            {r.backendRunStatus}
          </StatusBadge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message="Scenario Lab performs zero simulations in the frontend. Parameter sweeps and sensitivity calculations execute solely in the Rust backend (run_scenario_sweep)." />

      <div className="pill-row">
        <Tabs
          items={tabs}
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel="Scenario lab views"
        />

        <div style={{ display: "flex", gap: 8 }}>
          <Tooltip content="Coming in next phase — requires Rust scenario builder">
            <Button variant="secondary" size="sm" disabled>
              <SlidersHorizontal size={13} />
              Configure Envelope
            </Button>
          </Tooltip>
          <Tooltip content="Coming in next phase — executes in Rust run_scenario_sweep">
            <Button variant="primary" size="sm" disabled>
              <Play size={13} />
              Run Scenario Sweep
            </Button>
          </Tooltip>
        </div>
      </div>

      {activeTab === "matrix" && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Scenario Comparison Slots</h2>
              <p className="card-subtitle">
                Draft parameter envelopes awaiting backend simulation runner
              </p>
            </div>
            <StatusBadge variant="illustrative">illustrative</StatusBadge>
          </div>
          <DataTable
            rows={ILLUSTRATIVE_SCENARIOS}
            columns={columns}
            compact={settings.compactTables}
            searchPlaceholder="Filter scenario code, feed, or pathway…"
            searchPredicate={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.name.toLowerCase().includes(q) ||
              r.feedReference.toLowerCase().includes(q) ||
              r.pathwaySlot.toLowerCase().includes(q)
            }
          />
        </section>
      )}

      {activeTab === "envelope" && (
        <div className="grid-split-right">
          <BarChart
            series={SCENARIO_BAR_CHART_ILLUSTRATIVE}
            height={280}
            accent="orange"
          />
          <article className="card page-stack">
            <div>
              <h3 className="card-title">Execution Boundary</h3>
              <p className="card-subtitle">
                The comparison chart binds directly to generic result series
                returned by Rust. Sensitivity sweeps will appear here once Phase 3
                connects.
              </p>
            </div>
            <div className="kv-grid">
              <div className="kv-item">
                <div className="kv-label">Solver Engine</div>
                <div className="kv-value">Rust (Phase 3)</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">Client Math</div>
                <div className="kv-value">Disabled</div>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === "states" && (
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="card-title">Shared Feedback State Verification</h3>
              <p className="card-subtitle">
                Preview how scenario modules render empty, loading, and backend
                error states using shared components.
              </p>
            </div>
            <div className="pill-group" role="group" aria-label="Preview state">
              {(["illustrative", "empty", "loading", "error"] as PreviewMode[]).map(
                (m) => (
                  <button
                    key={m}
                    type="button"
                    className="pill-btn"
                    style={{ padding: "4px 10px", fontSize: 11, textTransform: "capitalize" }}
                    aria-pressed={previewState === m}
                    onClick={() => setPreviewState(m)}
                  >
                    {m}
                  </button>
                ),
              )}
            </div>
          </div>

          {previewState === "illustrative" && (
            <BarChart
              series={SCENARIO_BAR_CHART_ILLUSTRATIVE}
              height={240}
              accent="magenta"
            />
          )}
          {previewState === "empty" && (
            <EmptyState
              title="No scenario runs stored"
              description="Create a baseline scenario envelope once the Rust simulation runner is enabled in Phase 3."
            />
          )}
          {previewState === "loading" && (
            <LoadingState label="Waiting for Rust run_scenario_sweep…" rows={3} />
          )}
          {previewState === "error" && (
            <ErrorState
              title="Rust IPC endpoint unreachable"
              description="Command run_scenario_sweep is not registered yet in src-tauri/src/lib.rs."
              onRetry={() => setPreviewState("loading")}
            />
          )}
        </section>
      )}
    </div>
  );
}
