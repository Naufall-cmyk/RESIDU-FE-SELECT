import { useState, type FormEvent } from "react";
import { Code2, RotateCcw, Send } from "lucide-react";
import { ILLUSTRATIVE_SOURCES } from "../../data/illustrative";
import { serializeMaterialDraftContract } from "../../services/backendClient";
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
  const [draft, setDraft] = useState<MaterialDraftInput>(INITIAL_DRAFT);
  const [showJson, setShowJson] = useState(false);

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
          <h3 className="card-title">Material Feed Input Draft</h3>
          <p className="card-subtitle">
            Captures raw metadata and unvalidated assay slots. All scientific
            validation and mass-balance checks execute in the Rust backend.
          </p>
        </div>
        <StatusBadge variant="info">Schema Draft v2</StatusBadge>
      </div>

      <div className="section-label">1. Sample Identification</div>
      <div className="field-grid-3">
        <label className="field">
          <span className="field-label">Sample Code</span>
          <input
            className="input mono"
            placeholder="e.g. RM-BAY-06"
            value={draft.code}
            onChange={(e) => update("code", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Display Name</span>
          <input
            className="input"
            placeholder="Residue stream label"
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Feed Type</span>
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
          <span className="field-label">Origin Site</span>
          <input
            className="input"
            placeholder="Plant / stockpile location"
            value={draft.originSite}
            onChange={(e) => update("originSite", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Sample Date</span>
          <input
            type="date"
            className="input"
            value={draft.sampleDate}
            onChange={(e) => update("sampleDate", e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Provenance Reference</span>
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

      <div className="section-label">
        2. Raw Assay & Physical Slots (Unvalidated by Frontend)
      </div>
      <div className="field-grid-3">
        <label className="field">
          <span className="field-label">
            Moisture <span className="field-unit">wt%</span>
          </span>
          <input
            type="number"
            step="any"
            className="input mono"
            placeholder="Rust validates"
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
            placeholder="Rust validates"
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
            placeholder="Rust validates"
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
            placeholder="Rust validates"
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
            placeholder="Rust validates"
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
            placeholder="Rust validates"
            value={draft.bulkDensity}
            onChange={(e) => update("bulkDensity", e.target.value)}
          />
        </label>
      </div>

      <label className="field">
        <span className="field-label">Sampling Notes</span>
        <textarea
          className="textarea"
          placeholder="Record chain-of-custody notes, moisture conditioning, or assay lab comments…"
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
          }}
        >
          <RotateCcw size={13} />
          Clear Draft
        </Button>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Button type="submit" variant="secondary" size="sm">
            <Code2 size={13} />
            Inspect IPC Payload
          </Button>
          <Tooltip content="Coming in next phase — requires Rust validate_material_assay">
            <Button variant="primary" size="sm" disabled>
              <Send size={13} />
              Submit to Rust Backend
            </Button>
          </Tooltip>
        </div>
      </div>
    </form>
  );
}
