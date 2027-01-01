import { invoke } from "@tauri-apps/api/core";
import type { RouteKey } from "../data/plantLayout";
import { detectRuntimeEnvironment } from "./backendClient";

export interface RustRouteAssessmentSummary {
  route_id: string;
  route_name: string;
  status: string;
  confidence: string;
  reasons: string[];
  missing_data: string[];
  verification_status: string;
  supporting_study_count: number;
}

export interface RustRouteEvaluationResponse {
  sample_id: string;
  engine: string;
  rule_set_version: string;
  assessments: RustRouteAssessmentSummary[];
  final_recommended_route: string | null;
  final_recommendation_blocked_reason: string | null;
  uncalibrated_criteria: string[];
  disclaimer: string;
}

export interface RouteSyncResult {
  connected: boolean;
  message: string;
  byRoute: Partial<Record<RouteKey, RustRouteAssessmentSummary>>;
  blockedReason: string | null;
}

function normalizeRouteKey(raw: string): RouteKey | null {
  const upper = raw.toUpperCase();
  if (
    upper === "J1" ||
    upper === "J2" ||
    upper === "J3" ||
    upper === "J4" ||
    upper === "J5"
  ) {
    return upper;
  }
  return null;
}

/**
 * Attempts to synchronize route statuses with the Rust backend command
 * `evaluate_recovery_routes_cmd`. Gracefully degrades when running in browser
 * preview mode without Tauri IPC.
 *
 * Uses no invented laboratory values — passes `None` for unprovided assays so
 * Rust reports missing data honestly as `cannot_evaluate` / `missing_data`.
 */
export async function syncRoutesWithRustBackend(): Promise<RouteSyncResult> {
  const env = detectRuntimeEnvironment();
  if (!env.isTauriDesktop) {
    return {
      connected: false,
      message:
        "Browser preview mode — Tauri IPC is unavailable. Showing conceptual route definitions only.",
      byRoute: {},
      blockedReason:
        "Connect via Tauri desktop runtime to evaluate routes using the Rust scientific core.",
    };
  }

  try {
    const response = await invoke<RustRouteEvaluationResponse>(
      "evaluate_recovery_routes_cmd",
      {
        input: {
          sample_id: "3D-VIEW-NO-SAMPLE",
          label: "Unpopulated characterization check",
          total_fe_xrf: null,
          fe_bearing_phases_xrd: null,
          p90_um: null,
          fe_liberation: null,
          processing_history: null,
        },
        rules: null,
      },
    );

    const byRoute: Partial<Record<RouteKey, RustRouteAssessmentSummary>> = {};
    for (const item of response.assessments) {
      const key = normalizeRouteKey(item.route_id);
      if (key) byRoute[key] = item;
    }

    return {
      connected: true,
      message: `Synced with Rust engine (${response.rule_set_version}) — awaiting sample XRF/XRD input.`,
      byRoute,
      blockedReason: response.final_recommendation_blocked_reason,
    };
  } catch (err) {
    return {
      connected: false,
      message: `Rust IPC call failed: ${err instanceof Error ? err.message : String(err)}`,
      byRoute: {},
      blockedReason: "Unable to query Rust recovery_route_evaluation_engine.",
    };
  }
}
