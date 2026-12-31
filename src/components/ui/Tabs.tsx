import type { ReactNode } from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

export function Tabs<T extends string>({
  items,
  activeId,
  onChange,
  ariaLabel,
}: TabsProps<T>) {
  return (
    <div className="tabs-bar" role="tablist" aria-label={ariaLabel}>
      {items.map((item) => {
        const selected = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className="tab-btn"
            onClick={() => onChange(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span className="tab-count tabular">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
