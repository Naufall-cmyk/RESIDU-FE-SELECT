import { useState } from "react";
import type { ChartSeriesPayload } from "../../types/domain";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../ui/States";

interface BarChartProps {
  series: ChartSeriesPayload | null;
  height?: number;
  accent?: "orange" | "magenta";
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function BarChart({
  series,
  height = 248,
  accent = "orange",
  loading = false,
  error = null,
  onRetry,
}: BarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="card">
        <LoadingState label="Awaiting bar series payload…" rows={2} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <ErrorState description={error} onRetry={onRetry} />
      </div>
    );
  }

  if (!series || series.points.length === 0) {
    return (
      <div className="card">
        <EmptyState
          title="No category data bound"
          description="Connect the Rust backend to supply values for this bar chart."
        />
      </div>
    );
  }

  const width = 420;
  const pad = { top: 28, right: 16, bottom: 32, left: 16 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxVal = Math.max(...series.points.map((p) => p.value), 1) * 1.12;
  const slotW = innerW / series.points.length;
  const barW = Math.min(44, Math.max(20, slotW * 0.56));
  const fillColor =
    accent === "magenta" ? "var(--accent-magenta)" : "var(--accent-orange)";

  return (
    <section className="card" aria-label={series.title}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{series.title}</h3>
          {series.subtitle && <p className="card-subtitle">{series.subtitle}</p>}
        </div>
        {series.dataOrigin === "illustrative" ? (
          <StatusBadge variant="illustrative">illustrative</StatusBadge>
        ) : (
          <StatusBadge variant="success" dot>
            backend
          </StatusBadge>
        )}
      </div>

      <div className="chart-container" onMouseLeave={() => setHoveredIdx(null)}>
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${series.title}, ${series.points.length} categories (${series.dataOrigin})`}
        >
          {/* Baseline */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH}
            y2={pad.top + innerH}
            stroke="var(--divider)"
            strokeWidth="1"
          />

          {series.points.map((pt, i) => {
            const barH = Math.max(6, (pt.value / maxVal) * innerH);
            const x = pad.left + i * slotW + (slotW - barW) / 2;
            const y = pad.top + innerH - barH;
            const isHovered = hoveredIdx === i;

            return (
              <g
                key={`${series.id}-${pt.label}`}
                tabIndex={0}
                aria-label={`${pt.label}: ${pt.value} ${series.unit}`}
                style={{ cursor: "pointer", outline: "none" }}
                onMouseEnter={() => setHoveredIdx(i)}
                onFocus={() => setHoveredIdx(i)}
                onBlur={() => setHoveredIdx(null)}
              >
                <text
                  x={x + barW / 2}
                  y={y - 7}
                  textAnchor="middle"
                  fill={isHovered ? "var(--text-primary)" : "var(--text-secondary)"}
                  fontSize="11"
                  fontWeight={isHovered ? 600 : 500}
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {pt.value}
                </text>
                <rect
                  className="chart-bar-rect"
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="8"
                  ry="8"
                  fill={fillColor}
                  opacity={hoveredIdx === null || isHovered ? 0.94 : 0.42}
                  style={{
                    ["--bar-delay" as string]: `${i * 55}ms`,
                    transition:
                      "opacity 150ms ease, fill var(--duration-theme) ease",
                  }}
                />
                <text
                  x={x + barW / 2}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isHovered ? "var(--text-primary)" : "var(--text-muted)"}
                  fontSize="10.5"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && (
          <div
            className="chart-tooltip"
            style={{
              left: `${((pad.left + hoveredIdx * slotW + slotW / 2) / width) * 100}%`,
              top: "18px",
            }}
            role="status"
          >
            <div className="chart-tooltip-label">
              {series.points[hoveredIdx].label}
            </div>
            <div className="chart-tooltip-val">
              {series.points[hoveredIdx].value} {series.unit}
            </div>
            {series.dataOrigin === "illustrative" && (
              <div className="chart-tooltip-label">Illustrative placeholder</div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
