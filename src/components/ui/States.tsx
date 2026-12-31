import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="state-box" role="status">
      <div className="state-icon" aria-hidden="true">
        {icon ?? <Inbox size={19} />}
      </div>
      <h3 className="state-title">{title}</h3>
      <p className="state-desc">{description}</p>
      {action}
    </div>
  );
}

export function LoadingState({
  label = "Loading workspace module…",
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <h3 className="state-title">{label}</h3>
      <div
        style={{
          width: "min(320px, 100%)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
          marginTop: 6,
        }}
        aria-hidden="true"
      >
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="skeleton-line"
            style={{ width: i === rows - 1 ? "64%" : "100%" }}
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = "Backend data unavailable",
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state-box error" role="alert">
      <div className="state-icon" aria-hidden="true">
        <AlertTriangle size={19} />
      </div>
      <h3 className="state-title">{title}</h3>
      <p className="state-desc">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry Check
        </Button>
      )}
    </div>
  );
}
