import type { ReactNode } from "react";

export type BadgeVariant =
  | "neutral"
  | "illustrative"
  | "success"
  | "danger"
  | "warning"
  | "info"
  | "magenta"
  | "orange";

interface StatusBadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

export function StatusBadge({
  variant = "neutral",
  dot = false,
  children,
  className = "",
}: StatusBadgeProps) {
  return (
    <span className={`badge badge-${variant} ${className}`.trim()}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
