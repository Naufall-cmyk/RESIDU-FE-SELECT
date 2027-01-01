import { useMemo, useState } from "react";
import { BarChart3, FilePlus2, Layers } from "lucide-react";
import {
  ASSAY_BAR_CHART_ILLUSTRATIVE,
  ILLUSTRATIVE_MATERIALS,
  ILLUSTRATIVE_SOURCES,
} from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import type { MaterialRecord } from "../types/domain";
import { BarChart } from "../components/charts/BarChart";
import { DetailPanel } from "../components/domain/DetailPanel";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { MaterialInputForm } from "../components/domain/MaterialInputForm";
import { SourceCitationCard } from "../components/domain/SourceCitation";
import { DataTable, type TableColumn } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tabs, type TabItem } from "../components/ui/Tabs";

type MaterialTab = "registry" | "entry" | "profile";

const FEED_FILTERS: Array<"All" | MaterialRecord["feedType"]> = [
  "All",
  "Red Mud",
  "E-Waste Slag",
  "Jarosite",
  "Fly Ash",
  "Mill Scale",
];

export default function MaterialAnalysisPage() {
  const { settings, t } = useSettings();
  const [activeTab, setActiveTab] = useState<MaterialTab>("registry");
  const [feedFilter, setFeedFilter] = useState<"All" | MaterialRecord["feedType"]>("All");
  const [selected, setSelected] = useState<MaterialRecord | null>(null);
  const [contractPreview, setContractPreview] = useState<string | null>(null);

  const tabs: TabItem<MaterialTab>[] = [
    {
      id: "registry",
      label: t.materials.tabRegistry,
      count: ILLUSTRATIVE_MATERIALS.length,
      icon: <Layers size={14} />,
    },
    { id: "entry", label: t.materials.tabEntry, icon: <FilePlus2 size={14} /> },
    { id: "profile", label: t.materials.tabProfile, icon: <BarChart3 size={14} /> },
  ];

  const rows = useMemo(() => {
    if (feedFilter === "All") return ILLUSTRATIVE_MATERIALS;
    return ILLUSTRATIVE_MATERIALS.filter((r) => r.feedType === feedFilter);
  }, [feedFilter]);

  const columns = useMemo<TableColumn<MaterialRecord>[]>(
    () => [
      {
        key: "code",
        label: t.materials.colCode,
        sortable: true,
        sortValue: (r) => r.code,
        render: (r) => (
          <span className="mono" style={{ color: "var(--accent-orange)", fontWeight: 600 }}>
            {r.code}
          </span>
        ),
      },
      {
        key: "name",
        label: t.materials.colSample,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div style={{ fontWeight: 500 }}>{r.name}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {r.originSite}
            </div>
          </div>
        ),
      },
      {
        key: "feedType",
        label: t.materials.colFeedType,
        sortable: true,
        sortValue: (r) => r.feedType,
        render: (r) => <StatusBadge variant="neutral">{r.feedType}</StatusBadge>,
      },
      {
        key: "fe",
        label: "Fe₂O₃ (%)",
        align: "right",
        render: (r) => <span className="mono">{r.feContentPct}</span>,
      },
      {
        key: "ph",
        label: "pH",
        align: "right",
        render: (r) => <span className="mono">{r.phValue}</span>,
      },
      {
        key: "status",
        label: t.materials.colStatus,
        render: (r) => (
          <StatusBadge
            variant={
              r.backendStatus === "pending-rust-validation"
                ? "warning"
                : r.backendStatus === "queued"
                  ? "info"
                  : "neutral"
            }
          >
            {r.backendStatus}
          </StatusBadge>
        ),
      },
      {
        key: "origin",
        label: t.materials.colOrigin,
        render: () => <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>,
      },
    ],
    [t.common.illustrative, t.materials.colCode, t.materials.colFeedType, t.materials.colOrigin, t.materials.colSample, t.materials.colStatus],
  );

  const linkedSource = selected
    ? ILLUSTRATIVE_SOURCES.find((s) => s.id === selected.provenanceId) ?? null
    : null;

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message={t.materials.honestyMsg} />

      <div className="pill-row">
        <Tabs
          items={tabs}
          activeId={activeTab}
          onChange={setActiveTab}
          ariaLabel={t.nav.materials}
        />
      </div>

      {activeTab === "registry" && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{t.materials.registryTitle}</h2>
              <p className="card-subtitle">{t.materials.registrySub}</p>
            </div>
            <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
          </div>

          <DataTable
            rows={rows}
            columns={columns}
            compact={settings.compactTables}
            selectedRowId={selected?.id ?? null}
            onRowClick={setSelected}
            searchPlaceholder={t.materials.searchPlaceholder}
            emptyTitle={t.common.noMatchingRecords}
            emptyDescription={t.common.adjustFilter}
            searchPredicate={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.name.toLowerCase().includes(q) ||
              r.originSite.toLowerCase().includes(q) ||
              r.feedType.toLowerCase().includes(q)
            }
            toolbarExtra={
              <div className="pill-group" role="group" aria-label="Filter by feed type">
                {FEED_FILTERS.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="pill-btn"
                    style={{ padding: "4px 10px", fontSize: 11 }}
                    aria-pressed={feedFilter === type}
                    onClick={() => setFeedFilter(type)}
                  >
                    {type === "All" ? t.common.all : type}
                  </button>
                ))}
              </div>
            }
          />
        </section>
      )}

      {activeTab === "entry" && (
        <MaterialInputForm onPreviewContract={setContractPreview} />
      )}

      {activeTab === "profile" && (
        <div className="grid-split-right">
          <BarChart
            series={ASSAY_BAR_CHART_ILLUSTRATIVE}
            height={280}
            accent="magenta"
          />
          <article className="card page-stack">
            <div>
              <h3 className="card-title">{t.materials.assayContractTitle}</h3>
              <p className="card-subtitle">{t.materials.assayContractSub}</p>
            </div>
            <pre className="contract-pre">
{`{
  "command": "get_material_assay_series",
  "data_origin": "backend",
  "unit": "wt%",
  "points": [
    { "label": "Fe2O3", "value": "<from Rust>" },
    { "label": "Al2O3", "value": "<from Rust>" }
  ]
}`}
            </pre>
            <StatusBadge variant="warning" dot>
              {t.materials.phase2Target}
            </StatusBadge>
          </article>
        </div>
      )}

      <DetailPanel
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ""}
        subtitle={selected?.originSite}
        badge={
          selected && (
            <div style={{ display: "flex", gap: 6 }}>
              <StatusBadge variant="orange">{selected.code}</StatusBadge>
              <StatusBadge variant="illustrative">illustrative</StatusBadge>
            </div>
          )
        }
      >
        {selected && (
          <>
            <div className="kv-grid">
              <div className="kv-item">
                <div className="kv-label">{t.materials.detailFeedType}</div>
                <div className="kv-value">{selected.feedType}</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">{t.materials.detailSampleDate}</div>
                <div className="kv-value mono">{selected.sampleDate}</div>
              </div>
              <div className="kv-item">
                <div className="kv-label">{t.materials.detailMoistureFe}</div>
                <div className="kv-value mono">
                  {selected.moisturePct} / {selected.feContentPct}
                </div>
              </div>
              <div className="kv-item">
                <div className="kv-label">{t.materials.detailPh}</div>
                <div className="kv-value mono">{selected.phValue}</div>
              </div>
            </div>

            <div className="card" style={{ backgroundColor: "var(--surface-1)", padding: 14 }}>
              <div className="section-label" style={{ marginBottom: 6 }}>
                {t.materials.detailNotesTitle}
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
                {selected.notes}
              </p>
              <div style={{ marginTop: 10 }}>
                <StatusBadge variant="warning">{selected.backendStatus}</StatusBadge>
              </div>
            </div>

            {linkedSource && (
              <div>
                <div className="section-label" style={{ marginBottom: 8 }}>
                  {t.materials.detailLinkedCite}
                </div>
                <SourceCitationCard source={linkedSource} />
              </div>
            )}
          </>
        )}
      </DetailPanel>

      <Modal
        open={contractPreview !== null}
        onClose={() => setContractPreview(null)}
        title={t.materials.modalTitle}
        subtitle={t.materials.modalSub}
      >
        {contractPreview && <pre className="contract-pre">{contractPreview}</pre>}
      </Modal>
    </div>
  );
}
