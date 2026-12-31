import { useId, useMemo, useState } from "react";
import type { ChartDataPoint, ChartSeriesPayload } from "../../types/domain";
import { StatusBadge } from "../ui/StatusBadge";
import { EmptyState, ErrorState, LoadingState } from "../ui/States";

interface LineAreaChartProps {
  series: ChartSeriesPayload | null;
  height?: number;
  accent?: "magenta" | "orange";
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

interface CoordPoint {
  x: number;
  y: number;
  raw: ChartDataPoint;
}

/**
 * Generates a smooth monotone-like cubic Bezier path for visual clarity.
 * Pure rendering helper — performs zero scientific computation or smoothing
 * of underlying backend values.
 */
function buildSmoothPath(coords: CoordPoint[]): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
  let d = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX.toFixed(2)} ${p0.y.toFixed(2)}, ${midX.toFixed(2)} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export function LineAreaChart({
  series,
  height = 248,
  accent = "magenta",
  loading = false,
  error = null,
  onRetry,
}: LineAreaChartProps) {
  const gradientId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 640;
  const pad = { top: 20, right: 20, bottom: 32, left: 42 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const geometry = useMemo(() => {
    if (!series || series.points.length === 0) return null;
    const vals = series.points.map((p) => p.value);
    const minRaw = Math.min(...vals);
    const maxRaw = Math.max(...vals);
    const minVal = Math.max(0, Math.floor((minRaw * 0.72) / 10) * 10);
    const maxVal = Math.max(minVal + 20, Math.ceil((maxRaw * 1.15) / 10) * 10);
    const range = maxVal - minVal || 1;

    const coords: CoordPoint[] = series.points.map((raw, i) => {
      const x =
        series.points.length === 1
          ? pad.left + innerW / 2
          : pad.left + (i / (series.points.length - 1)) * innerW;
      const y = pad.top + innerH - ((raw.value - minVal) / range) * innerH;
      return { x, y, raw };
    });

    const linePath = buildSmoothPath(coords);
    const baseY = pad.top + innerH;
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baseY.toFixed(2)} L ${coords[0].x.toFixed(2)} ${baseY.toFixed(2)} Z`;

    const ticks = Array.from({ length: 4 }, (_, i) => {
      const ratio = i / 3;
      const value = Math.round(minVal + range * ratio);
      const y = pad.top + innerH - ratio * innerH;
      return { value, y };
    });

    return { coords, linePath, areaPath, ticks, baseY };
  }, [series, innerH, innerW, pad.left, pad.top]);

  const strokeColor =
    accent === "orange" ? "var(--accent-orange)" : "var(--accent-magenta)";
  const softStop =
    accent === "orange" ? "rgba(255, 154, 85, 0.28)" : "rgba(217, 74, 155, 0.30)";

  if (loading) {
    return (
      <div className="card">
        <LoadingState label="Awaiting time-series payload…" rows={2} />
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

  if (!series || !geometry) {
    return (
      <div className="card">
        <EmptyState
          title="No time-series data bound"
          description="Connect the Rust backend command to populate this chart series."
        />
      </div>
    );
  }

  const activePoint = hoveredIdx !== null ? geometry.coords[hoveredIdx] : null;

  return (
    <section className="card" aria-label={series.title}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{series.title}</h3>
          {series.subtitle && <p className="card-subtitle">{series.subtitle}</p>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="citation-chip mono">{series.unit}</span>
          {series.dataOrigin === "illustrative" ? (
            <StatusBadge variant="illustrative">illustrative</StatusBadge>
          ) : (
            <StatusBadge variant="success" dot>
              backend
            </StatusBadge>
          )}
        </div>
      </div>

      <div className="chart-container" onMouseLeave={() => setHoveredIdx(null)}>
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${series.title}, ${series.points.length} data points (${series.dataOrigin})`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={softStop} />
              <stop offset="100%" stopColor="rgba(0,0,0,0)" />
            </linearGradient>
          </defs>

          {/* Ultra-thin horizontal gridlines */}
          {geometry.ticks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={tick.y}
                y2={tick.y}
                stroke="var(--grid-line)"
                strokeWidth="1"
              />
              <text
                x={pad.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10.5"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {tick.value}
              </text>
            </g>
          ))}

          {/* Area fill */}
          <path
            key={`${series.id}-area`}
            className="chart-area-path"
            d={geometry.areaPath}
            fill={`url(#${gradientId})`}
          />

          {/* Smooth line draw */}
          <path
            key={`${series.id}-line`}
            className="chart-line-path"
            d={geometry.linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.4"
            strokeLinecap="round"
            style={{
              ["--line-length" as string]: "1600",
              transition: "stroke var(--duration-theme) ease",
            }}
          />

          {/* Hover vertical guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={pad.top}
              y2={geometry.baseY}
              stroke="var(--border-strong)"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
          )}

          {/* X-axis labels & interactive hover targets */}
          {geometry.coords.map((pt, i) => {
            const isHovered = hoveredIdx === i;
            return (
              <g key={`${pt.raw.label}-${i}`}>
                <text
                  x={pt.x}
                  y={height - 10}
                  textAnchor="middle"
                  fill={isHovered ? "var(--text-primary)" : "var(--text-muted)"}
                  fontSize="10.5"
                >
                  {pt.raw.label}
                </text>
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5"
                    fill={strokeColor}
                    stroke="var(--surface-1)"
                    strokeWidth="2"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="18"
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${pt.raw.label}: ${pt.raw.value} ${series.unit}`}
                  style={{ cursor: "pointer", outline: "none" }}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {activePoint && (
          <div
            className="chart-tooltip"
            style={{
              left: `${(activePoint.x / width) * 100}%`,
              top: `${(activePoint.y / height) * 100}%`,
            }}
            role="status"
          >
            <div className="chart-tooltip-label">{activePoint.raw.label}</div>
            <div className="chart-tooltip-val">
              {activePoint.raw.value} {series.unit}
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
