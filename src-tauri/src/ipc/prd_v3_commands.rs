use crate::domain::{FeDepletionEvidence, PhaseObservation, ScRouteHistory, ScientificCoreError};
use crate::energy_cost::{
    CostComponentInput, RouteCostAssessment, RouteEnergyBaseline, StoichiometryResult,
    compute_sensible_heat_mj, compute_stoichiometry, evaluate_route_cost,
    manuscript_energy_baselines,
};
use crate::global_engine::{GlobalEvaluationResult, evaluate_global_gates};
use crate::route_engine::RouteId;
use crate::threshold_registry::{
    ThresholdRegistryEntry, TransferabilityScenarioResult, TransferabilitySensitivityInput,
    default_threshold_registry, evaluate_k3_k5_scenario,
};

#[tauri::command]
pub fn evaluate_global_gates_cmd(
    sample_id: String,
    sc_route: Option<ScRouteHistory>,
    fe_depletion: Option<FeDepletionEvidence>,
    phase_observations: Vec<PhaseObservation>,
) -> GlobalEvaluationResult {
    evaluate_global_gates(
        &sample_id,
        sc_route.as_ref(),
        fe_depletion.as_ref(),
        &phase_observations,
    )
}

#[tauri::command]
pub fn get_threshold_registry_cmd() -> Vec<ThresholdRegistryEntry> {
    default_threshold_registry()
}

#[tauri::command]
pub fn evaluate_k3_k5_sensitivity_cmd(
    input: TransferabilitySensitivityInput,
) -> TransferabilityScenarioResult {
    evaluate_k3_k5_scenario(&input)
}

#[tauri::command]
pub fn compute_sensible_heat_cmd(
    mass_kg: f64,
    cp_kj_per_kg_k: f64,
    t0_c: f64,
    tf_c: f64,
) -> Result<f64, ScientificCoreError> {
    compute_sensible_heat_mj(mass_kg, cp_kj_per_kg_k, t0_c, tf_c)
}

#[tauri::command]
pub fn compute_stoichiometry_cmd(
    route_id: RouteId,
    basis_mass_dry_ton: f64,
    fe2o3_phase_wt_pct: f64,
) -> Result<StoichiometryResult, ScientificCoreError> {
    compute_stoichiometry(route_id, basis_mass_dry_ton, fe2o3_phase_wt_pct)
}

#[tauri::command]
pub fn evaluate_route_cost_cmd(
    route_id: RouteId,
    currency: String,
    inputs: Vec<CostComponentInput>,
    fe_recovered_kg_per_ton: Option<f64>,
) -> RouteCostAssessment {
    evaluate_route_cost(route_id, &currency, &inputs, fe_recovered_kg_per_ton)
}

#[tauri::command]
pub fn get_manuscript_energy_baselines_cmd() -> Vec<RouteEnergyBaseline> {
    manuscript_energy_baselines()
}
