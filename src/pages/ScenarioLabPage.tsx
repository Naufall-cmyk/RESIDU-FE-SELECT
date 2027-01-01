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
  const { settings, t } = useSettings();
  const [activeTab, setActiveTab] = useState<ScenarioTab>("matrix");
  const [previewState, setPreviewState] = useState<PreviewMode>("illustrative");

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
          <Tooltip content={t.common.comingNextPhase}>
            <Button variant="primary" size="sm" disabled>
              <Play size={13} />
              {t.scenarios.runSweepBtn}
            </Button>
          </Tooltip>
        </div>
      </div>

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
