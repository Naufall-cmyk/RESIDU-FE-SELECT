import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Cpu,
  GitBranch,
  Layers,
  ServerCrash,
} from "lucide-react";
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

const PERIODS: { id: PeriodKey; label: string }[] = [
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
];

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
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const metrics = OVERVIEW_METRICS_ILLUSTRATIVE[period];
  const lineSeries = OVERVIEW_LINE_CHART_ILLUSTRATIVE[period];

  return (
    <div className="page-stack page-enter">
      <HonestyBanner />

      {/* V45 §2.4 Row 1: Period Filter Pills */}
      <div className="pill-row">
        <div className="pill-group" role="group" aria-label="Illustrative window">
          {PERIODS.map((p) => (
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
            Rust Backend: Offline (Phase 2+)
          </StatusBadge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate("settings")}
          >
            Runtime Status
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
        <BarChart
          series={OVERVIEW_BAR_CHART_ILLUSTRATIVE}
          height={260}
          accent="orange"
        />
      </section>

      {/* V45 §2.4 Row 4: Lower Insight Cards */}
      <section className="grid-insights" aria-label="Workspace modules overview">
        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Material Slots</h3>
              <p className="card-subtitle">Awaiting Rust assay validation</p>
            </div>
            <StatusBadge variant="illustrative">illustrative</StatusBadge>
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
              Open Material Analysis
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Provenance Sources</h3>
              <p className="card-subtitle">Citation slots linked across modules</p>
            </div>
            <StatusBadge variant="illustrative">illustrative</StatusBadge>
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
              Browse Literature Center
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>

        <article className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Rust IPC Readiness</h3>
              <p className="card-subtitle">Planned backend command boundaries</p>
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
              Inspect Decision Contracts
              <ArrowRight size={13} />
            </Button>
          </div>
        </article>
      </section>
    </div>
  );
}
