import { useMemo, useState } from "react";
import { Code2, Play, ShieldAlert } from "lucide-react";
import {
  DECISION_CHART_ILLUSTRATIVE,
  ILLUSTRATIVE_PATHWAYS,
  ILLUSTRATIVE_SOURCES,
} from "../data/illustrative";
import { useSettings } from "../context/SettingsContext";
import {
  executeRouteEvaluationInRust,
  type RouteEvaluationResponse,
} from "../services/scientificIpc";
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
  const [evaluating, setEvaluating] = useState(false);
  const [evalMessage, setEvalMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [rustEval, setRustEval] = useState<RouteEvaluationResponse | null>(null);

  async function handleExecuteEvaluation() {
    setEvaluating(true);
    setEvalMessage(null);
    const outcome = await executeRouteEvaluationInRust();
    setEvalMessage({ ok: outcome.ok, text: outcome.message });
    if (outcome.ok && outcome.data) {
      setRustEval(outcome.data);
    }
    setEvaluating(false);
  }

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
            <StatusBadge variant={rustEval ? "success" : "warning"} dot>
              {rustEval ? "Evaluated via Rust" : t.decision.notConnected}
            </StatusBadge>
            <Tooltip content="evaluate_recovery_routes_cmd">
              <Button
                variant="primary"
                size="sm"
                disabled={evaluating}
                onClick={() => void handleExecuteEvaluation()}
              >
                <Play size={13} />
                {evaluating ? "Evaluating…" : t.decision.executeBtn}
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>

      {evalMessage && (
        <div
          role={evalMessage.ok ? "status" : "alert"}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            fontSize: 12,
            backgroundColor: evalMessage.ok
              ? "var(--success-tint)"
              : "var(--danger-tint)",
            color: evalMessage.ok ? "var(--success)" : "var(--danger)",
          }}
        >
          {evalMessage.text}
        </div>
      )}

      {rustEval && (
        <section className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 className="card-title">Rust Route Evaluation Output ({rustEval.rule_set_version})</h3>
              <p className="card-subtitle">
                {rustEval.final_recommendation_blocked_reason ?? rustEval.disclaimer}
              </p>
            </div>
            <StatusBadge variant="warning">Final Route: None (Uncalibrated)</StatusBadge>
          </div>
          <div className="table-scroll">
            <table className={`data-table ${settings.compactTables ? "compact" : ""}`}>
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Status</th>
                  <th>Confidence</th>
                  <th>Missing Data</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {rustEval.assessments.map((a) => (
                  <tr key={a.route_id}>
                    <td className="mono" style={{ fontWeight: 600, color: "var(--accent-magenta)" }}>
                      {a.route_id.toUpperCase()}
                    </td>
                    <td>
                      <StatusBadge variant="warning">{a.status}</StatusBadge>
                    </td>
                    <td className="mono" style={{ fontSize: 11 }}>{a.confidence}</td>
                    <td className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {a.missing_data.join(", ") || "—"}
                    </td>
                    <td style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>
                      {a.reasons[0] ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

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
