import { useMemo, useState } from "react";
import { LayoutGrid, List, Upload } from "lucide-react";
import { ILLUSTRATIVE_SOURCES } from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import type { ProvenanceSource } from "../types/domain";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { SourceCitationCard } from "../components/domain/SourceCitation";
import { Button } from "../components/ui/Button";
import { DataTable, type TableColumn } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tabs, type TabItem } from "../components/ui/Tabs";
import { Tooltip } from "../components/ui/Tooltip";

type SourceFilter = "all" | ProvenanceSource["category"];

export default function LiteratureCenterPage() {
  const { settings } = useSettings();
  const [category, setCategory] = useState<SourceFilter>("all");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [inspected, setInspected] = useState<ProvenanceSource | null>(null);

  const tabs: TabItem<SourceFilter>[] = [
    { id: "all", label: "All Sources", count: ILLUSTRATIVE_SOURCES.length },
    { id: "hydrometallurgy", label: "Hydrometallurgy" },
    { id: "pyrometallurgy", label: "Pyrometallurgy" },
    { id: "standards", label: "Standards" },
    { id: "internal", label: "Internal Docs" },
  ];

  const rows = useMemo(() => {
    if (category === "all") return ILLUSTRATIVE_SOURCES;
    return ILLUSTRATIVE_SOURCES.filter((s) => s.category === category);
  }, [category]);

  const columns = useMemo<TableColumn<ProvenanceSource>[]>(
    () => [
      {
        key: "code",
        label: "Code",
        sortable: true,
        sortValue: (r) => r.code,
        render: (r) => (
          <span className="mono" style={{ color: "var(--accent-orange)", fontWeight: 600 }}>
            {r.code}
          </span>
        ),
      },
      {
        key: "title",
        label: "Reference Title",
        sortable: true,
        sortValue: (r) => r.title,
        render: (r) => (
          <div>
            <div style={{ fontWeight: 500 }}>{r.title}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {r.authors}
            </div>
          </div>
        ),
      },
      {
        key: "year",
        label: "Year",
        sortable: true,
        sortValue: (r) => r.year,
        align: "right",
        render: (r) => <span className="mono">{r.year}</span>,
      },
      {
        key: "category",
        label: "Category",
        render: (r) => <StatusBadge variant="neutral">{r.category}</StatusBadge>,
      },
      {
        key: "verification",
        label: "Status",
        render: (r) => (
          <StatusBadge
            variant={
              r.verification === "verified"
                ? "success"
                : r.verification === "pending-review"
                  ? "warning"
                  : "illustrative"
            }
          >
            {r.verification}
          </StatusBadge>
        ),
      },
    ],
    [],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message="Citation records shown here use placeholder metadata and synthetic DOIs solely to verify provenance layout and copy-citation interactions." />

      <div className="pill-row">
        <Tabs
          items={tabs}
          activeId={category}
          onChange={setCategory}
          ariaLabel="Literature categories"
        />

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="pill-group" role="group" aria-label="View layout">
            <button
              type="button"
              className="pill-btn"
              style={{ padding: "5px 10px" }}
              aria-pressed={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
              aria-label="Card grid view"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              className="pill-btn"
              style={{ padding: "5px 10px" }}
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              aria-label="Table view"
            >
              <List size={14} />
            </button>
          </div>

          <Tooltip content="Coming in next phase — requires Rust document indexer">
            <Button variant="primary" size="sm" disabled>
              <Upload size={13} />
              Import BibTeX / PDF
            </Button>
          </Tooltip>
        </div>
      </div>

      {viewMode === "cards" ? (
        <section className="grid-2col" aria-label="Provenance source cards">
          {rows.map((src) => (
            <SourceCitationCard
              key={src.id}
              source={src}
              onInspect={setInspected}
            />
          ))}
        </section>
      ) : (
        <section className="card">
          <DataTable
            rows={rows}
            columns={columns}
            compact={settings.compactTables}
            onRowClick={setInspected}
            searchPlaceholder="Search title, code, or author…"
            searchPredicate={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.title.toLowerCase().includes(q) ||
              r.authors.toLowerCase().includes(q)
            }
          />
        </section>
      )}

      <Modal
        open={inspected !== null}
        onClose={() => setInspected(null)}
        title={inspected ? `${inspected.code} — Provenance Record` : ""}
        subtitle={inspected?.venue}
      >
        {inspected && (
          <>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>
              {inspected.title}
            </h3>
            <p style={{ margin: 0, fontSize: 12.2, color: "var(--text-secondary)" }}>
              {inspected.summary}
            </p>
            <div className="kv-grid">
              <div className="kv-item">
                <div className="kv-label">Year</div>
                <div className="kv-value mono">{inspected.year}</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">Verification</div>
                <div className="kv-value">{inspected.verification}</div>
              </div>
              <div className="kv-item" style={{ gridColumn: "1 / -1" }}>
                <div className="kv-label">Bound Modules</div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 6,
                    marginTop: 5,
                  }}
                >
                  {inspected.boundModules.map((mod) => (
                    <StatusBadge key={mod} variant="magenta">
                      {mod}
                    </StatusBadge>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
