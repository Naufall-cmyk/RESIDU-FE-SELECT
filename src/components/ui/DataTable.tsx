import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { EmptyState } from "./States";

export interface TableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  align?: "left" | "right";
}

interface DataTableProps<T extends { id: string }> {
  rows: T[];
  columns: TableColumn<T>[];
  searchPlaceholder?: string;
  searchPredicate?: (row: T, query: string) => boolean;
  onRowClick?: (row: T) => void;
  selectedRowId?: string | null;
  compact?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarExtra?: ReactNode;
}

export function DataTable<T extends { id: string }>({
  rows,
  columns,
  searchPlaceholder = "Filter records…",
  searchPredicate,
  onRowClick,
  selectedRowId,
  compact = false,
  emptyTitle = "No matching records",
  emptyDescription = "Adjust your search filter or connect the Rust backend to populate entries.",
  toolbarExtra,
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const filteredRows = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const base =
      trimmed && searchPredicate
        ? rows.filter((r) => searchPredicate(r, trimmed))
        : rows;

    if (!sortKey) return base;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return base;
    const getter = col.sortValue;
    return [...base].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, query, searchPredicate, sortKey, sortDir, columns]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  return (
    <div>
      {(searchPredicate || toolbarExtra) && (
        <div className="table-toolbar">
          {searchPredicate ? (
            <div className="table-search">
              <Search
                size={14}
                className="table-search-icon"
                aria-hidden="true"
              />
              <input
                type="search"
                className="input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </div>
          ) : (
            <div />
          )}
          {toolbarExtra}
        </div>
      )}

      {filteredRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="table-scroll">
          <table className={`data-table ${compact ? "compact" : ""}`}>
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={col.sortable ? "sortable" : undefined}
                    style={{ textAlign: col.align ?? "left" }}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        aria-label={`Sort by ${col.label}`}
                      >
                        <span>{col.label}</span>
                        {sortKey === col.key ? (
                          sortDir === "asc" ? (
                            <ArrowUp size={12} />
                          ) : (
                            <ArrowDown size={12} />
                          )
                        ) : (
                          <ArrowUpDown size={12} style={{ opacity: 0.45 }} />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => {
                const isSelected = row.id === selectedRowId;
                return (
                  <tr
                    key={row.id}
                    className={`${onRowClick ? "clickable" : ""} ${
                      isSelected ? "selected" : ""
                    }`.trim()}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        style={{ textAlign: col.align ?? "left" }}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
