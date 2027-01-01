import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  GitBranch,
  Layers,
  ServerCrash,
} from "lucide-react";
import { useSettings } from "../context/SettingsContext";
import {
  ILLUSTRATIVE_MATERIALS,
  ILLUSTRATIVE_SOURCES,
  OVERVIEW_BAR_CHART_ILLUSTRATIVE,
  OVERVIEW_LINE_CHART_ILLUSTRATIVE,
  OVERVIEW_METRICS_ILLUSTRATIVE,
} from "../data/illustrative";
import { PLANNED_RUST_CONTRACTS } from "../services/backendClient";
import type { PageId } from "../types/domain";
import { BarChart } from "../components/charts/BarChart";
import { LineAreaChart } from "../components/charts/LineAreaChart";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { Button } from "../components/ui/Button";
import { MetricCard } from "../components/ui/MetricCard";
import { StatusBadge } from "../components/ui/StatusBadge";

type PeriodKey = "7d" | "30d" | "90d";

const METRIC_ICONS = [
  <Layers size={15} key="layers" />,
  <GitBranch size={15} key="branch" />,
  <BookOpen size={15} key="book" />,
  <Cpu size={15} key="cpu" />,
];

export default function OverviewPage({
  onNavigate,
}: {
  onNavigate: (page: PageId) => void;
}) {
  const { t } = useSettings();
  const [period, setPeriod] = useState<PeriodKey>("30d");

  const periods: { id: PeriodKey; label: string }[] = [
    { id: "7d", label: t.overview.period7d },
    { id: "30d", label: t.overview.period30d },
    { id: "90d", label: t.overview.period90d },
  ];

  const metrics = useMemo(() => {
    const labelMap: Record<string, string> = {
      "m-records": t.overview.metricLabels.records,
      "m-pathways": t.overview.metricLabels.pathways,
      "m-sources": t.overview.metricLabels.sources,
      "m-contracts": t.overview.metricLabels.contracts,
    };
    return OVERVIEW_METRICS_ILLUSTRATIVE[period].map((m) => ({
      ...m,
      label: labelMap[m.id] ?? m.label,
    }));
  }, [period, t.overview.metricLabels]);

  const lineSeries = useMemo(
    () => ({
      ...OVERVIEW_LINE_CHART_ILLUSTRATIVE[period],
      title: t.overview.lineChartTitle,
      subtitle: t.overview.lineChartSub,
    }),
    [period, t.overview.lineChartSub, t.overview.lineChartTitle],
  );

  const barSeries = useMemo(
    () => ({
      ...OVERVIEW_BAR_CHART_ILLUSTRATIVE,
      title: t.overview.barChartTitle,
      subtitle: t.overview.barChartSub,
    }),
    [t.overview.barChartSub, t.overview.barChartTitle],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner />

      {/* V45 §2.4 Row 1: Period Filter Pills */}
      <div className="pill-row">
        <div className="pill-group" role="group" aria-label="Illustrative window">
          {periods.map((p) => (
            <button
              key={p.id}
              type="button"
              className="pill-btn"
              aria-pressed={period === p.id}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <StatusBadge variant="warning" dot>
            {t.overview.rustOfflineBadge}
          </StatusBadge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate("settings")}
          >
            {t.overview.runtimeStatusBtn}
          </Button>
        </div>
      </div>

      {/* V45 §2.4 Row 2: 4-Column Metric Cards */}
      <section className="grid-metrics" aria-label="Workspace summary metrics">
        {metrics.map((metric, idx) => (
          <MetricCard
            key={`${period}-${metric.id}`}
            metric={metric}
            icon={METRIC_ICONS[idx]}
            index={idx}
          />
        ))}
      </section>

      {/* V45 §2.4 Row 3: Wide Magenta Line/Area + Narrow Orange Bar Chart */}
      <section className="grid-analytics" aria-label="Primary analytics slots">
        <LineAreaChart series={lineSeries} height={260} accent="magenta" />
        <BarChart series={barSeries} height={260} accent="orange" />
      </section>

      {/* V45 §2.4 Row 4: Lower Insight Cards */}
      <section className="grid-insights" aria-label="Workspace modules overview">
        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">{t.overview.recentMaterialsTitle}</h3>
              <p className="card-subtitle">{t.overview.recentMaterialsSub}</p>
            </div>
            <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ILLUSTRATIVE_MATERIALS.slice(0, 3).map((mat) => (
              <div
                key={mat.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 10,
                  backgroundColor: "var(--surface-2)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: "var(--accent-orange)" }}>
                    {mat.code}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--text-primary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {mat.name}
                  </div>
                </div>
                <StatusBadge variant="neutral">{mat.feedType}</StatusBadge>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("materials")}
            >
              {t.overview.openMaterialsBtn}
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">{t.overview.provenanceTitle}</h3>
              <p className="card-subtitle">{t.overview.provenanceSub}</p>
            </div>
            <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ILLUSTRATIVE_SOURCES.slice(0, 3).map((src) => (
              <div
                key={src.id}
                style={{
                  padding: "8px 10px",
                  borderRadius: 10,
                  backgroundColor: "var(--surface-2)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                    {src.code} · {src.year}
                  </span>
                  <StatusBadge
                    variant={
                      src.verification === "verified"
                        ? "success"
                        : src.verification === "pending-review"
                          ? "warning"
                          : "illustrative"
                    }
                  >
                    {src.verification}
                  </StatusBadge>
                </div>
                <div
                  style={{
                    fontSize: 11.8,
                    color: "var(--text-primary)",
                    marginTop: 3,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {src.title}
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("literature")}
            >
              {t.overview.browseLiteratureBtn}
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">{t.overview.ipcTitle}</h3>
              <p className="card-subtitle">{t.overview.ipcSub}</p>
            </div>
            <ServerCrash size={15} style={{ color: "var(--text-muted)" }} aria-hidden="true" />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {PLANNED_RUST_CONTRACTS.slice(0, 4).map((contract) => (
              <div
                key={contract.command}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  padding: "7px 10px",
                  borderRadius: 10,
                  backgroundColor: "var(--surface-2)",
                }}
              >
                <span
                  className="mono"
                  style={{
                    fontSize: 10.8,
                    color: "var(--text-primary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {contract.command}
                </span>
                <StatusBadge variant="neutral">{contract.phase}</StatusBadge>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate("decision")}
            >
              {t.overview.inspectDecisionBtn}
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>
      </section>
    </div>
  );
}
