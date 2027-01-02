import { invoke } from "@tauri-apps/api/core";
import type { MaterialDraftInput } from "../types/domain";
import { detectRuntimeEnvironment } from "./backendClient";

/**
 * Typed frontend IPC wrappers calling real Rust/Tauri commands registered in
 * `src-tauri/src/lib.rs`.
 *
 * ZERO scientific rules or scoring formulas run in TypeScript.
 * In browser preview mode (no Tauri IPC), functions return an explicit
 * `{ ok: false, message }` instead of fabricating backend results.
 */

export interface IpcOutcome<T> {
  ok: boolean;
  data?: T;
  message: string;
}

export interface MaterialClassificationResponse {
  sample_id: string;
  engine: string;
  rule_set_version: string;
  material_class: string;
  completeness: string;
  reasons: string[];
  missing_required_fields: string[];
  missing_optional_fields: string[];
  uncalibrated_or_unverified_rules: string[];
  caveat: string;
}

export interface RouteEvaluationResponse {
  sample_id: string;
  engine: string;
  rule_set_version: string;
  assessments: {
    route_id: string;
    route_name: string;
    status: string;
    confidence: string;
    reasons: string[];
    satisfied_criteria: string[];
    unsatisfied_criteria: string[];
    missing_data: string[];
    verification_status: string;
    supporting_study_count: number;
  }[];
  final_recommended_route: string | null;
  final_recommendation_blocked_reason: string | null;
  uncalibrated_criteria: string[];
  disclaimer: string;
}

export interface K3K5SweepRow {
  k3_limit_c: number;
  k5_limit_pct: number;
  k3_pass: boolean | null;
  k5_pass: boolean | null;
  resulting_evidence_level: string;
  disclaimer: string;
}

function buildRustMaterialInput(draft: MaterialDraftInput) {
  const sampleId = draft.code.trim() || `DRAFT-${Date.now()}`;
  const dateStr = draft.sampleDate || new Date().toISOString().slice(0, 10);
  const srcRef = draft.provenanceId || "frontend-draft-form";
  const feNum = Number(draft.feContentPct);

  return {
    sample_id: sampleId,
    label: draft.name.trim() || sampleId,
    total_fe_xrf:
      draft.feContentPct.trim() !== "" && Number.isFinite(feNum)
        ? {
            value: feNum,
            unit: "wt_percent_fe",
            method: "xrf",
            origin: "laboratory_measurement",
            recorded_date: dateStr,
            source_ref: srcRef,
          }
        : null,
    // XRD phases are not supplied by the minimal draft form yet -> Rust reports BDK honestly
    fe_bearing_phases_xrd: null,
    p90_um: null,
    fe_liberation: null,
    processing_history: null,
  };
}

export async function submitMaterialToRustBackend(
  draft: MaterialDraftInput,
): Promise<
  IpcOutcome<{
    classification: MaterialClassificationResponse;
    persistedSampleId?: string;
  }>
> {
  const env = detectRuntimeEnvironment();
  if (!env.isTauriDesktop) {
    return {
      ok: false,
      message:
        "Submit requires the Tauri desktop runtime (`npm run tauri dev`). Browser preview has no Rust IPC.",
    };
  }

  const rustInput = buildRustMaterialInput(draft);

  try {
    await invoke("validate_material_input", { input: rustInput });
    const classification = await invoke<MaterialClassificationResponse>(
      "classify_material_cmd",
      { input: rustInput, rules: null },
    );

    let persistedSampleId: string | undefined;
    if (draft.code.trim() && draft.name.trim()) {
      const saved = await invoke<{ id: string }>("db_create_sample", {
        req: {
          sample_code: draft.code.trim(),
          name: draft.name.trim(),
          origin_site: draft.originSite.trim() || null,
          data_class: "user_sample",
          sample_date: draft.sampleDate || new Date().toISOString().slice(0, 10),
          notes: draft.notes.trim() || null,
        },
      });
      persistedSampleId = saved.id;

      if (rustInput.total_fe_xrf) {
        await invoke("db_add_measurement", {
          req: {
            sample_id: saved.id,
            parameter_key: "total_fe_xrf",
            numeric_value: rustInput.total_fe_xrf.value,
            text_value: null,
            unit: "wt% Fe",
            method: "xrf",
            data_origin: "laboratory_measurement",
            data_class: "user_sample",
            recorded_date: rustInput.total_fe_xrf.recorded_date,
            source_ref: rustInput.total_fe_xrf.source_ref,
            verification_status: "needs_verification",
          },
        });
      }
    }

    return {
      ok: true,
      data: { classification, persistedSampleId },
      message: persistedSampleId
        ? `Classified as ${classification.material_class.toUpperCase()} (${classification.completeness}) and saved to SQLite.`
        : `Classified as ${classification.material_class.toUpperCase()} (${classification.completeness}). Add sample code & name to persist in SQLite.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Rust backend rejected submission: ${formatIpcError(err)}`,
    };
  }
}

export async function executeRouteEvaluationInRust(
  sampleId = "DECISION-UNPOPULATED",
): Promise<IpcOutcome<RouteEvaluationResponse>> {
  const env = detectRuntimeEnvironment();
  if (!env.isTauriDesktop) {
    return {
      ok: false,
      message:
        "Execute Evaluation requires the Tauri desktop runtime (`npm run tauri dev`). Browser preview has no Rust IPC.",
    };
  }

  try {
    const response = await invoke<RouteEvaluationResponse>(
      "evaluate_recovery_routes_cmd",
      {
        input: {
          sample_id: sampleId,
          label: "Evaluation request from Decision Support",
          total_fe_xrf: null,
          fe_bearing_phases_xrd: null,
          p90_um: null,
          fe_liberation: null,
          processing_history: null,
        },
        rules: null,
      },
    );

    return {
      ok: true,
      data: response,
      message: `Evaluated ${response.assessments.length} routes via Rust engine (${response.rule_set_version}). Final recommendation remains blocked while criteria are uncalibrated.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Route evaluation failed: ${formatIpcError(err)}`,
    };
  }
}

/**
 * Executes the PRD V3.0 §8.3 K3 (40/50/60 °C) × K5 (15/20/25%) transferability
 * sensitivity sweep in Rust without mutating baseline or material measurements.
 */
export async function runK3K5ScenarioSweepInRust(
  observedTempDeltaC = 45,
  observedCompDeltaPct = 18,
): Promise<IpcOutcome<K3K5SweepRow[]>> {
  const env = detectRuntimeEnvironment();
  if (!env.isTauriDesktop) {
    return {
      ok: false,
      message:
        "Run Scenario Sweep requires the Tauri desktop runtime (`npm run tauri dev`). Browser preview has no Rust IPC.",
    };
  }

  const k3Values = [40, 50, 60];
  const k5Values = [15, 20, 25];

  try {
    const rows: K3K5SweepRow[] = [];
    for (const k3 of k3Values) {
      for (const k5 of k5Values) {
        const res = await invoke<K3K5SweepRow>("evaluate_k3_k5_sensitivity_cmd", {
          input: {
            k3_limit_c: k3,
            k5_limit_pct: k5,
            observed_temp_delta_c: observedTempDeltaC,
            observed_comp_delta_pct: observedCompDeltaPct,
          },
        });
        rows.push(res);
      }
    }

    return {
      ok: true,
      data: rows,
      message: `Completed ${rows.length} K3×K5 transferability sensitivity scenarios in Rust (baseline unchanged).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `Scenario sweep failed: ${formatIpcError(err)}`,
    };
  }
}

function formatIpcError(err: unknown): string {
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object") return JSON.stringify(err);
  return String(err);
}
