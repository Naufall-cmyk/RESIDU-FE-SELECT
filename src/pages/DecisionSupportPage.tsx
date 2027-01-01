import { useMemo, useState } from "react";
import { Code2, Play, ShieldAlert } from "lucide-react";
import {
  DECISION_CHART_ILLUSTRATIVE,
  ILLUSTRATIVE_PATHWAYS,
  ILLUSTRATIVE_SOURCES,
} from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import type { DecisionPathwaySlot } from "../types/domain";
import { BarChart } from "../components/charts/BarChart";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { SourceCitationCard } from "../components/domain/SourceCitation";
import { Button } from "../components/ui/Button";
import { DataTable, type TableColumn } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tooltip } from "../components/ui/Tooltip";

export default function DecisionSupportPage() {
  const { settings, t } = useSettings();
  const [inspectPathway, setInspectPathway] =
    useState<DecisionPathwaySlot | null>(null);

  const columns = useMemo<TableColumn<DecisionPathwaySlot>[]>(
    () => [
      {
        key: "code",
        label: t.decision.colCode,
        sortable: true,
        sortValue: (r) => r.code,
        render: (r) => (
          <span className="mono" style={{ color: "var(--accent-magenta)", fontWeight: 600 }}>
            {r.code}
          </span>
        ),
      },
      {
        key: "name",
        label: t.decision.colPathway,
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div style={{ fontWeight: 500 }}>{r.name}</div>
            <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
              {r.processClass}
            </div>
          </div>
        ),
      },
      {
        key: "weights",
        label: t.decision.colWeights,
        render: (r) => (
          <span style={{ color: "var(--text-secondary)", fontSize: 11.5 }}>
            {r.criteriaWeightSlot}
          </span>
        ),
      },
      {
        key: "verdict",
        label: t.decision.colVerdict,
        render: (r) => (
          <StatusBadge
            variant={r.backendVerdict === "pending-rust" ? "warning" : "neutral"}
          >
            {r.backendVerdict === "pending-rust"
              ? t.decision.pendingRust
              : t.decision.awaitingInput}
          </StatusBadge>
        ),
      },
      {
        key: "action",
        label: t.decision.colContract,
        align: "right",
        render: (r) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setInspectPathway(r);
            }}
          >
            <Code2 size={13} />
            {t.common.inspect}
          </Button>
        ),
      },
    ],
    [t.common.inspect, t.decision.awaitingInput, t.decision.colCode, t.decision.colContract, t.decision.colPathway, t.decision.colVerdict, t.decision.colWeights, t.decision.pendingRust],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message={t.decision.honestyMsg} />

      <div className="card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                backgroundColor: "var(--warning-tint)",
                color: "var(--warning)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <ShieldAlert size={18} />
            </div>
            <div>
              <h2 className="card-title">{t.decision.boundaryTitle}</h2>
              <p className="card-subtitle">{t.decision.boundarySub}</p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusBadge variant="warning" dot>
              {t.decision.notConnected}
            </StatusBadge>
            <Tooltip content={t.common.comingNextPhase}>
              <Button variant="primary" size="sm" disabled>
                <Play size={13} />
                {t.decision.executeBtn}
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="grid-split-right">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">{t.decision.matrixTitle}</h3>
              <p className="card-subtitle">{t.decision.matrixSub}</p>
            </div>
            <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
          </div>
          <DataTable
            rows={ILLUSTRATIVE_PATHWAYS}
            columns={columns}
            compact={settings.compactTables}
            onRowClick={setInspectPathway}
            searchPlaceholder={t.decision.searchPlaceholder}
            emptyTitle={t.common.noMatchingRecords}
            emptyDescription={t.common.adjustFilter}
            searchPredicate={(r, q) =>
              r.code.toLowerCase().includes(q) ||
              r.name.toLowerCase().includes(q) ||
              r.processClass.toLowerCase().includes(q)
            }
          />
        </section>

        <BarChart
          series={DECISION_CHART_ILLUSTRATIVE}
          height={290}
          accent="orange"
        />
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">{t.decision.citationsTitle}</h3>
            <p className="card-subtitle">{t.decision.citationsSub}</p>
          </div>
          <StatusBadge variant="illustrative">{t.common.illustrative}</StatusBadge>
        </div>
        <div className="grid-2col">
          {ILLUSTRATIVE_SOURCES.slice(0, 2).map((src) => (
            <SourceCitationCard key={src.id} source={src} />
          ))}
        </div>
      </section>

      <Modal
        open={inspectPathway !== null}
        onClose={() => setInspectPathway(null)}
        title={inspectPathway ? `${inspectPathway.code} — Contract Slot` : ""}
        subtitle={t.decision.modalSub}
      >
        {inspectPathway && (
          <>
            <pre className="contract-pre">
{JSON.stringify(
  {
    pathway_code: inspectPathway.code,
    process_class: inspectPathway.processClass,
    required_commands: inspectPathway.requiredCommands,
    scientific_verdict: "PENDING_RUST_BACKEND",
    citation_id: inspectPathway.citationId,
  },
  null,
  2,
)}
            </pre>
            <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
              {t.decision.modalFoot}
            </p>
          </>
        )}
      </Modal>
    </div>
  );
}
