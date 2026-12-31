import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { MetricItem } from "../../types/domain";

interface MetricCardProps {
  metric: MetricItem;
  icon?: ReactNode;
  index?: number;
}

export function MetricCard({ metric, icon, index = 0 }: MetricCardProps) {
  const TrendIcon =
    metric.trend === "up"
      ? ArrowUpRight
      : metric.trend === "down"
        ? ArrowDownRight
        : Minus;

  return (
    <article
      className="card card-interactive metric-card stagger-card"
      style={{ ["--stagger-delay" as string]: `${index * 55}ms` }}
    >
      <div className="metric-top">
        <span className="metric-label">{metric.label}</span>
        {icon && (
          <span style={{ color: "var(--text-muted)" }} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <div className="metric-value-row">
        <span className="metric-value tabular">{metric.value}</span>
        {metric.unit && <span className="metric-unit">{metric.unit}</span>}
      </div>

      <div className="metric-footer">
        <span className={`metric-delta ${metric.trend ?? "neutral"}`}>
          <TrendIcon size={13} aria-hidden="true" />
          {metric.delta ?? "—"}
        </span>
        {metric.dataOrigin === "illustrative" && (
          <StatusBadge variant="illustrative">illustrative</StatusBadge>
        )}
      </div>
    </article>
  );
}
