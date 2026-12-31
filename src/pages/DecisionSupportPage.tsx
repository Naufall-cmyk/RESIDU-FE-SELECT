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
  const { settings } = useSettings();
  const [inspectPathway, setInspectPathway] =
    useState<DecisionPathwaySlot | null>(null);

  const columns = useMemo<TableColumn<DecisionPathwaySlot>[]>(
    () => [
      {
        key: "code",
        label: "Code",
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
        label: "Candidate Pathway Slot",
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
        label: "Criteria Weights",
        render: (r) => (
          <span style={{ color: "var(--text-secondary)", fontSize: 11.5 }}>
            {r.criteriaWeightSlot}
          </span>
        ),
      },
      {
        key: "verdict",
        label: "Backend Verdict",
        render: (r) => (
          <StatusBadge
            variant={r.backendVerdict === "pending-rust" ? "warning" : "neutral"}
          >
            {r.backendVerdict === "pending-rust"
              ? "Pending Rust Engine"
              : "Awaiting Input"}
          </StatusBadge>
        ),
      },
      {
        key: "action",
        label: "Contract",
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
            Inspect
          </Button>
        ),
      },
    ],
    [],
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message="Decision Support contains zero frontend scoring rules, rankings, or feasibility thresholds. All multi-criteria evaluation is reserved for Rust evaluate_decision_matrix." />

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
              <h2 className="card-title">Rust Decision Engine — Phase 3 Boundary</h2>
              <p className="card-subtitle">
                Pathway scoring, TRL classification, and trade-off verdicts are
                strictly disabled in the browser until IPC connects.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusBadge variant="warning" dot>
              Not Connected
            </StatusBadge>
            <Tooltip content="Coming in next phase — executes in Rust backend">
              <Button variant="primary" size="sm" disabled>
                <Play size={13} />
                Execute Evaluation
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="grid-split-right">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Candidate Pathway Matrix</h3>
              <p className="card-subtitle">
                Structural slots for multi-criteria comparison returned by backend
              </p>
            </div>
            <StatusBadge variant="illustrative">illustrative</StatusBadge>
          </div>
          <DataTable
            rows={ILLUSTRATIVE_PATHWAYS}
            columns={columns}
            compact={settings.compactTables}
            onRowClick={setInspectPathway}
            searchPlaceholder="Filter pathway code or class…"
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
            <h3 className="card-title">Decision Criteria Citations</h3>
            <p className="card-subtitle">
              Reference slots backing multi-criteria definitions (audit trail)
            </p>
          </div>
          <StatusBadge variant="illustrative">illustrative</StatusBadge>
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
        subtitle="Expected Rust backend IPC specification (no client-side computation)."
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
              Click-through provenance linking guarantees every industrial decision
              returned by Rust cites its underlying literature or standard.
            </p>
          </>
        )}
      </Modal>
    </div>
  );
}
