import { useMemo, useState } from "react";
import { Play, SlidersHorizontal } from "lucide-react";
import {
  ILLUSTRATIVE_SCENARIOS,
  SCENARIO_BAR_CHART_ILLUSTRATIVE,
} from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import {
  runK3K5ScenarioSweepInRust,
  type K3K5SweepRow,
} from "../services/scientificIpc";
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
  const { settings, t } = useSettings();
  const [activeTab, setActiveTab] = useState<ScenarioTab>("matrix");
  const [previewState, setPreviewState] = useState<PreviewMode>("illustrative");
  const [sweeping, setSweeping] = useState(false);
  const [sweepMessage, setSweepMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [sweepRows, setSweepRows] = useState<K3K5SweepRow[] | null>(null);

  async function handleRunSweep() {
    setSweeping(true);
    setSweepMessage(null);
    const outcome = await runK3K5ScenarioSweepInRust();
    setSweepMessage({ ok: outcome.ok, text: outcome.message });
    if (outcome.ok && outcome.data) {
      setSweepRows(outcome.data);
    }
    setSweeping(false);
  }

  const tabs: TabItem<ScenarioTab>[] = [
    {
      id: "matrix",
      label: t.scenarios.tabMatrix,
      count: ILLUSTRATIVE_SCENARIOS.length,
    },
    { id: "envelope", label: t.scenarios.tabEnvelope },
    { id: "states", label: t.scenarios.tabStates },
  ];

  const columns = useMemo<TableColumn<ScenarioRecord>[]>(
    () => [
      {
        key: "code",
        label: t.scenarios.colCode,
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
        label: t.scenarios.colScenario,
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
        label: t.scenarios.colSl,
        render: (r) => (
          <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
            {r.solidLiquidRatio}
          </span>
        ),
      },
      {
        key: "temp",
        label: t.scenarios.colTemp,
        render: (r) => (
          <span style={{ color: "var(--text-muted)", fontSize: 11.5 }}>
            {r.temperatureTarget}
          </span>
        ),
      },
      {
        key: "status",
        label: t.scenarios.colRun,
        render: (r) => (
          <StatusBadge
            variant={r.backendRunStatus === "queued-phase-2" ? "info" : "neutral"}
          >
            {r.backendRunStatus}
          </StatusBadge>
        ),
      },
    ],
    [t.scenarios.colCode, t.scenarios.colRun, t.scenarios.colScenario, t.scenarios.colSl, t.scenarios.colTemp],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message={t.scenarios.honestyMsg} />

      <div className="pill-row">
        <Tabs
          items={tabs}
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel={t.nav.scenarios}
        />

        <div style={{ display: "flex", gap: 8 }}>
          <Tooltip content={t.common.comingNextPhase}>
            <Button variant="secondary" size="sm" disabled>
              <SlidersHorizontal size={13} />
              {t.scenarios.configureBtn}
            </Button>
          </Tooltip>
          <Tooltip content="evaluate_k3_k5_sensitivity_cmd (K3 40/50/60°C × K5 15/20/25%)">
            <Button
              variant="primary"
              size="sm"
              disabled={sweeping}
              onClick={() => void handleRunSweep()}
            >
              <Play size={13} />
              {sweeping ? "Running…" : t.scenarios.runSweepBtn}
            </Button>
          </Tooltip>
        </div>
      </div>

      {sweepMessage && (
        <div
          role={sweepMessage.ok ? "status" : "alert"}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            fontSize: 12,
            backgroundColor: sweepMessage.ok
              ? "var(--success-tint)"
              : "var(--danger-tint)",
            color: sweepMessage.ok ? "var(--success)" : "var(--danger)",
          }}
        >
          {sweepMessage.text}
        </div>
      )}

      {sweepRows && (
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="card-title">K3 × K5 Transferability Sensitivity Sweep (Rust)</h3>
              <p className="card-subtitle">
                Updates evidence transferability classification only; baseline and measured data remain unchanged.
              </p>
            </div>
            <StatusBadge variant="info">9 Scenarios</StatusBadge>
          </div>
          <div className="table-scroll">
            <table className={`data-table ${settings.compactTables ? "compact" : ""}`}>
              <thead>
                <tr>
                  <th>K3 Limit (°C)</th>
                  <th>K5 Limit (%)</th>
                  <th>K3 Pass</th>
                  <th>K5 Pass</th>
                  <th>Evidence Level</th>
                </tr>
              </thead>
              <tbody>
                {sweepRows.map((row) => (
                  <tr key={`${row.k3_limit_c}-${row.k5_limit_pct}`}>
                    <td className="mono">{row.k3_limit_c} °C</td>
                    <td className="mono">{row.k5_limit_pct}%</td>
                    <td>{row.k3_pass === null ? "—" : row.k3_pass ? "Pass" : "Fail"}</td>
                    <td>{row.k5_pass === null ? "—" : row.k5_pass ? "Pass" : "Fail"}</td>
                    <td>
                      <StatusBadge
                        variant={
                          row.resulting_evidence_level === "high"
                            ? "success"
                            : row.resulting_evidence_level === "medium"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {row.resulting_evidence_level.toUpperCase()}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "matrix" && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{t.scenarios.matrixTitle}</h2>
              <p className="card-subtitle">{t.scenarios.matrixSub}</p>
            </div>
            <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
          </div>
          <DataTable
            rows={ILLUSTRATIVE_SCENARIOS}
            columns={columns}
            compact={settings.compactTables}
            searchPlaceholder={t.scenarios.searchPlaceholder}
            emptyTitle={t.common.noMatchingRecords}
            emptyDescription={t.common.adjustFilter}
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
              <h3 className="card-title">{t.scenarios.boundaryTitle}</h3>
              <p className="card-subtitle">{t.scenarios.boundarySub}</p>
            </div>
            <div className="kv-grid">
              <div className="kv-item">
                <div className="kv-label">{t.scenarios.solverEngine}</div>
                <div className="kv-value">Rust (Phase 3)</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">{t.scenarios.clientMath}</div>
                <div className="kv-value">{t.scenarios.disabledLabel}</div>
              </div>
            </div>
          </article>
        </div>
      )}

      {activeTab === "states" && (
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="card-title">{t.scenarios.statesTitle}</h3>
              <p className="card-subtitle">{t.scenarios.statesSub}</p>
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
              title={t.scenarios.emptyTitle}
              description={t.scenarios.emptyDesc}
            />
          )}
          {previewState === "loading" && (
            <LoadingState label={t.scenarios.loadingLabel} rows={3} />
          )}
          {previewState === "error" && (
            <ErrorState
              title={t.scenarios.errorTitle}
              description={t.scenarios.errorDesc}
              onRetry={() => setPreviewState("loading")}
            />
          )}
        </section>
      )}
    </div>
  );
}
