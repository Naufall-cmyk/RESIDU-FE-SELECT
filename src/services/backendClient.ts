import type {
  BackendContractEntry,
  MaterialDraftInput,
} from "../types/domain";

/**
 * Typed boundary between the RESIDU-FE SELECT 2.0 React frontend and the
 * Rust/Tauri backend.
 *
 * IMPORTANT:
 * - Zero scientific rules, scoring formulas, thresholds, or simulations live
 *   in the frontend.
 * - Commands below document the contract for upcoming Rust backend phases.
 */

export interface RuntimeEnvironment {
  isTauriDesktop: boolean;
  runtimeLabel: string;
  backendConnected: boolean;
  engineVersion: string;
}

export function detectRuntimeEnvironment(): RuntimeEnvironment {
  const hasTauriInternals =
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

  return {
    isTauriDesktop: hasTauriInternals,
    runtimeLabel: hasTauriInternals
      ? "Tauri Desktop Shell"
      : "Browser Preview (No IPC)",
    backendConnected: false,
    engineVersion: "Rust scientific engine — next phase",
  };
}

export const PLANNED_RUST_CONTRACTS: BackendContractEntry[] = [
  {
    command: "validate_material_assay",
    module: "materials",
    purpose: "Schema, mass-balance, and chemical unit validation for feed inputs.",
    status: "planned",
    phase: "Phase 2",
  },
  {
    command: "list_material_records",
    module: "materials",
    purpose: "Query persisted residue samples with linked provenance metadata.",
    status: "planned",
    phase: "Phase 2",
  },
  {
    command: "evaluate_decision_matrix",
    module: "decision",
    purpose: "Run multi-criteria pathway screening and feasibility logic in Rust.",
    status: "planned",
    phase: "Phase 3",
  },
  {
    command: "run_scenario_sweep",
    module: "scenarios",
    purpose: "Execute thermodynamic/process envelope simulations on backend.",
    status: "planned",
    phase: "Phase 3",
  },
  {
    command: "load_plant_mesh_manifest",
    module: "plant3d",
    purpose: "Serve validated glTF/CAD plant layout coordinates and unit tags.",
    status: "planned",
    phase: "Phase 4",
  },
  {
    command: "export_provenance_bundle",
    module: "literature",
    purpose: "Export verifiable citation & audit package (CSV/JSON/PDF).",
    status: "planned",
    phase: "Phase 4",
  },
];

/**
 * Serializes a draft material input into the JSON contract payload expected
 * by the upcoming Rust command `validate_material_assay`.
 * Does NOT validate scientific thresholds or transform physical units.
 */
export function serializeMaterialDraftContract(draft: MaterialDraftInput) {
  return {
    command: "validate_material_assay",
    schema_version: "2.0.0-draft",
    source: "frontend-draft-form",
    payload: {
      sample_code: draft.code.trim(),
      name: draft.name.trim(),
      feed_type: draft.feedType,
      origin_site: draft.originSite.trim(),
      sample_date: draft.sampleDate,
      raw_inputs_unvalidated: {
        moisture_pct: draft.moisturePct || null,
        fe_content_pct: draft.feContentPct || null,
        al_content_pct: draft.alContentPct || null,
        sio2_content_pct: draft.sio2ContentPct || null,
        ph: draft.phValue || null,
        bulk_density_kg_m3: draft.bulkDensity || null,
        particle_d50_um: draft.particleD50 || null,
      },
      provenance_source_id: draft.provenanceId || null,
      notes: draft.notes.trim(),
    },
    scientific_evaluation: "PENDING_RUST_BACKEND",
  };
}
