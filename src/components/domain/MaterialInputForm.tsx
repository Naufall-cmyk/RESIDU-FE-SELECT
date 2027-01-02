import { useState, type FormEvent } from "react";
import { Code2, RotateCcw, Send } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { ILLUSTRATIVE_SOURCES } from "../../data/illustrative";
import { serializeMaterialDraftContract } from "../../services/backendClient";
import {
  submitMaterialToRustBackend,
  type MaterialClassificationResponse,
} from "../../services/scientificIpc";
import type { MaterialDraftInput, MaterialRecord } from "../../types/domain";
import { Button } from "../ui/Button";
import { StatusBadge } from "../ui/StatusBadge";
import { Tooltip } from "../ui/Tooltip";

const INITIAL_DRAFT: MaterialDraftInput = {
  code: "",
  name: "",
  feedType: "Red Mud",
  originSite: "",
  sampleDate: "2026-12-31",
  moisturePct: "",
  feContentPct: "",
  alContentPct: "",
  sio2ContentPct: "",
  phValue: "",
  bulkDensity: "",
  particleD50: "",
  provenanceId: ILLUSTRATIVE_SOURCES[0]?.id ?? "",
  notes: "",
};

const FEED_TYPES: MaterialRecord["feedType"][] = [
  "Red Mud",
  "E-Waste Slag",
  "Jarosite",
  "Fly Ash",
  "Mill Scale",
];

export function MaterialInputForm({
  onPreviewContract,
}: {
  onPreviewContract?: (jsonPayload: string) => void;
}) {
  const { t } = useSettings();
  const [draft, setDraft] = useState<MaterialDraftInput>(INITIAL_DRAFT);
  const [showJson, setShowJson] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<{
    ok: boolean;
    text: string;
    classification?: MaterialClassificationResponse;
  } | null>(null);

  async function handleSubmitRust() {
    setSubmitting(true);
    setSubmitMessage(null);
    const outcome = await submitMaterialToRustBackend(draft);
    setSubmitMessage({
      ok: outcome.ok,
      text: outcome.message,
      classification: outcome.data?.classification,
    });
    setSubmitting(false);
  }

  function update<K extends keyof MaterialDraftInput>(
    key: K,
    value: MaterialDraftInput[K],
  ) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function handleInspect(e: FormEvent) {
    e.preventDefault();
    const json = JSON.stringify(serializeMaterialDraftContract(draft), null, 2);
    if (onPreviewContract) {
      onPreviewContract(json);
    } else {
      setShowJson(true);
    }
  }

  const contractJson = JSON.stringify(
    serializeMaterialDraftContract(draft),
    null,
    2,
  );

  return (
    <form className="card page-stack" onSubmit={handleInspect}>
      <div className="card-header" style={{ marginBottom: 4 }}>
        <div>
          <h3 className="card-title">{t.materials.formTitle}</h3>
          <p className="card-subtitle">{t.materials.formSub}</p>
        </div>
        <StatusBadge variant="info">{t.materials.schemaDraft}</StatusBadge>
      </div>

      <div className="section-label">{t.materials.sec1}</div>
      <div className="field-grid-3">
        <label className="field">
          <span className="field-label">{t.materials.sampleCode}</span>
          <input
            className="input mono"
            placeholder="e.g. RM-BAY-06"
            value={draft.code}
            onChange={(e) => update("code", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.materials.displayName}</span>
          <input
            className="input"
            placeholder={t.materials.displayName}
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.materials.feedType}</span>
          <select
            className="select"
            value={draft.feedType}
            onChange={(e) =>
              update("feedType", e.target.value as MaterialRecord["feedType"])
            }
          >
            {FEED_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">{t.materials.originSite}</span>
          <input
            className="input"
            placeholder={t.materials.originSite}
            value={draft.originSite}
            onChange={(e) => update("originSite", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.materials.sampleDate}</span>
          <input
            type="date"
            className="input"
            value={draft.sampleDate}
            onChange={(e) => update("sampleDate", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.materials.provenanceRef}</span>
          <select
            className="select"
            value={draft.provenanceId}
            onChange={(e) => update("provenanceId", e.target.value)}
          >
            {ILLUSTRATIVE_SOURCES.map((src) => (
              <option key={src.id} value={src.id}>
                {src.code} — {src.year} ({src.verification})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="section-label">{t.materials.sec2}</div>
      <div className="field-grid-3">
        <label className="field">
          <span className="field-label">
            Moisture <span className="field-unit">wt%</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.moisturePct}
            onChange={(e) => update("moisturePct", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            Fe₂O₃ / Fe <span className="field-unit">wt%</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.feContentPct}
            onChange={(e) => update("feContentPct", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            Al₂O₃ / Al <span className="field-unit">wt%</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.alContentPct}
            onChange={(e) => update("alContentPct", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            SiO₂ <span className="field-unit">wt%</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.sio2ContentPct}
            onChange={(e) => update("sio2ContentPct", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            pH <span className="field-unit">1:10 slurry</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.phValue}
            onChange={(e) => update("phValue", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">
            Bulk Density <span className="field-unit">kg/m³</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder={t.materials.rustValidates}
            value={draft.bulkDensity}
            onChange={(e) => update("bulkDensity", e.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span className="field-label">{t.materials.notes}</span>
        <textarea
          className="textarea"
          placeholder={t.materials.notesPlaceholder}
          value={draft.notes}
          onChange={(e) => update("notes", e.target.value)}
        />
      </label>

      {showJson && (
        <div>
          <div className="section-label" style={{ marginBottom: 6 }}>
            Serialized Rust IPC Payload Preview
          </div>
          <pre className="contract-pre">{contractJson}</pre>
        </div>
      )}

      {submitMessage && (
        <div
          role={submitMessage.ok ? "status" : "alert"}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            fontSize: 12,
            backgroundColor: submitMessage.ok
              ? "var(--success-tint)"
              : "var(--danger-tint)",
            color: submitMessage.ok ? "var(--success)" : "var(--danger)",
          }}
        >
          <div>{submitMessage.text}</div>
          {submitMessage.classification && (
            <div style={{ marginTop: 6, color: "var(--text-secondary)", fontSize: 11.2 }}>
              {submitMessage.classification.reasons.join(" ")}
            </div>
          )}
        </div>
      )}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          paddingTop: 6,
          borderTop: "1px solid var(--divider)",
        }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setDraft(INITIAL_DRAFT);
            setShowJson(false);
            setSubmitMessage(null);
          }}
        >
          <RotateCcw size={13} />
          {t.materials.clearDraft}
        </Button>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Button type="submit" variant="secondary" size="sm">
            <Code2 size={13} />
            {t.materials.inspectIpc}
          </Button>
          <Tooltip content="validate_material_input + classify_material_cmd + SQLite">
            <Button
              variant="primary"
              size="sm"
              disabled={submitting}
              onClick={() => void handleSubmitRust()}
            >
              <Send size={13} />
              {submitting ? "Submitting…" : t.materials.submitRust}
            </Button>
          </Tooltip>
        </div>
      </div>
    </form>
  );
}
