use serde::{Deserialize, Serialize};

use crate::domain::ScientificCoreError;
use crate::route_engine::RouteId;

/// PRD V3.0 §9.1 — Standard comparison basis: 1 metric ton dry residue.
pub const DRY_RESIDUE_BASIS_TON: f64 = 1.0;
/// Exact conversion: 1 GJ = 1000 MJ / 3.6 MJ/kWh ≈ 277.7777778 kWh.
pub const GJ_TO_KWH: f64 = 1000.0 / 3.6;

/// Molar masses (g/mol) for stoichiometry reference reactions (IUPAC rounded).
const M_FE2O3: f64 = 159.688;
const M_H2: f64 = 2.016;
const M_C: f64 = 12.011;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DataCompletenessFlag {
    Complete,
    Partial,
    Bdk,
}

/// Computes sensible heat `Q_sensible = m * cp * (Tf - T0)` in MJ.
/// Rejects zero, negative, or non-finite mass `m` and non-finite inputs.
pub fn compute_sensible_heat_mj(
    mass_kg: f64,
    cp_kj_per_kg_k: f64,
    t0_c: f64,
    tf_c: f64,
) -> Result<f64, ScientificCoreError> {
    if !mass_kg.is_finite() || mass_kg <= 0.0 {
        return Err(ScientificCoreError::InvalidNumericValue {
            field: "mass_kg".into(),
            value: mass_kg.to_string(),
            reason: "mass must be strictly positive and finite".into(),
        });
    }
    if !cp_kj_per_kg_k.is_finite() || cp_kj_per_kg_k <= 0.0 {
        return Err(ScientificCoreError::InvalidNumericValue {
            field: "cp_kj_per_kg_k".into(),
            value: cp_kj_per_kg_k.to_string(),
            reason: "heat capacity must be strictly positive and finite".into(),
        });
    }
    if !t0_c.is_finite() || !tf_c.is_finite() {
        return Err(ScientificCoreError::InvalidNumericValue {
            field: "temperature".into(),
            value: format!("t0={t0_c}, tf={tf_c}"),
            reason: "temperatures must be finite".into(),
        });
    }
    Ok((mass_kg * cp_kj_per_kg_k * (tf_c - t0_c)) / 1000.0)
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct StoichiometryResult {
    pub route_id: RouteId,
    pub reaction: String,
    pub basis_mass_dry_ton: f64,
    pub fe2o3_mass_kg: f64,
    pub reagent_name: String,
    pub stoichiometric_demand_kg: f64,
    pub assumption_note: String,
}

/// Computes strictly separated stoichiometric reductant demand for J2, J3, or J4
/// from explicit Fe₂O₃ phase mass (never silently equating total Fe to hematite).
pub fn compute_stoichiometry(
    route_id: RouteId,
    basis_mass_dry_ton: f64,
    fe2o3_phase_wt_pct: f64,
) -> Result<StoichiometryResult, ScientificCoreError> {
    if !basis_mass_dry_ton.is_finite() || basis_mass_dry_ton <= 0.0 {
        return Err(ScientificCoreError::InvalidNumericValue {
            field: "basis_mass_dry_ton".into(),
            value: basis_mass_dry_ton.to_string(),
            reason: "basis mass must be strictly positive and finite".into(),
        });
    }
    if !fe2o3_phase_wt_pct.is_finite() || !(0.0..=100.0).contains(&fe2o3_phase_wt_pct) {
        return Err(ScientificCoreError::OutOfPhysicalBounds {
            field: "fe2o3_phase_wt_pct".into(),
            value: fe2o3_phase_wt_pct,
            min: 0.0,
            max: 100.0,
            unit: "wt% Fe2O3".into(),
        });
    }

    let fe2o3_mass_kg = basis_mass_dry_ton * 1000.0 * (fe2o3_phase_wt_pct / 100.0);
    let mol_fe2o3 = fe2o3_mass_kg * 1000.0 / M_FE2O3;

    let (reaction, reagent_name, demand_g) = match route_id {
        // 3Fe2O3 + H2 -> 2Fe3O4 + H2O (1/3 mol H2 per mol Fe2O3)
        RouteId::J2 => (
            "3Fe2O3 + H2 -> 2Fe3O4 + H2O",
            "H2",
            (mol_fe2o3 / 3.0) * M_H2,
        ),
        // Fe2O3 + 3H2 -> 2Fe + 3H2O (3 mol H2 per mol Fe2O3)
        RouteId::J3 => ("Fe2O3 + 3H2 -> 2Fe + 3H2O", "H2", (mol_fe2o3 * 3.0) * M_H2),
        // Fe2O3 + 3C -> 2Fe + 3CO (3 mol C per mol Fe2O3)
        RouteId::J4 => ("Fe2O3 + 3C -> 2Fe + 3CO", "C", (mol_fe2o3 * 3.0) * M_C),
        _ => {
            return Err(ScientificCoreError::InvalidRuleSet {
                rule_id: format!("STOICH-{route_id:?}"),
                reason: "stoichiometric reduction demand applies only to J2, J3, and J4".into(),
            });
        }
    };

    Ok(StoichiometryResult {
        route_id,
        reaction: reaction.into(),
        basis_mass_dry_ton,
        fe2o3_mass_kg,
        reagent_name: reagent_name.into(),
        stoichiometric_demand_kg: demand_g / 1000.0,
        assumption_note:
            "Ideal stoichiometric demand computed from explicit Fe2O3 phase fraction; NOT actual process consumption."
                .into(),
    })
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CostComponentInput {
    pub name: String,
    pub quantity: Option<f64>,
    pub unit_price: Option<f64>,
    pub currency: String,
    pub unit: String,
    pub effective_date: String,
    pub source_ref: String,
    pub is_assumption: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CostComponentResult {
    pub name: String,
    pub cost: Option<f64>,
    pub currency: String,
    pub status: DataCompletenessFlag,
    pub reason: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RouteCostAssessment {
    pub route_id: RouteId,
    pub currency: String,
    pub components: Vec<CostComponentResult>,
    /// Sum of *available* components ONLY; never disguised as full OPEX if partial.
    pub partial_known_sum: Option<f64>,
    pub complete_total_cost: Option<f64>,
    pub cost_per_kg_fe_recovered: Option<f64>,
    pub completeness: DataCompletenessFlag,
    pub missing_components: Vec<String>,
    pub note: String,
}

/// Evaluates PRD V3.0 §9.5–9.6 cost model.
/// - Missing price or quantity yields `Bdk` (NEVER zero).
/// - Partial sums are explicitly separated from complete total cost.
/// - `cost_per_kg_fe_recovered` stays `None` (BDK) whenever recovery is absent.
pub fn evaluate_route_cost(
    route_id: RouteId,
    currency: &str,
    inputs: &[CostComponentInput],
    fe_recovered_kg_per_ton: Option<f64>,
) -> RouteCostAssessment {
    let mut results = Vec::new();
    let mut missing = Vec::new();
    let mut known_sum = 0.0_f64;
    let mut known_count = 0usize;

    for inp in inputs {
        match (inp.quantity, inp.unit_price) {
            (Some(q), Some(p)) if q.is_finite() && p.is_finite() && q >= 0.0 && p >= 0.0 => {
                let c = q * p;
                known_sum += c;
                known_count += 1;
                results.push(CostComponentResult {
                    name: inp.name.clone(),
                    cost: Some(c),
                    currency: inp.currency.clone(),
                    status: DataCompletenessFlag::Complete,
                    reason: format!(
                        "{} ({}) — source: {}",
                        if inp.is_assumption {
                            "assumption"
                        } else {
                            "actual"
                        },
                        inp.effective_date,
                        inp.source_ref
                    ),
                });
            }
            _ => {
                missing.push(inp.name.clone());
                results.push(CostComponentResult {
                    name: inp.name.clone(),
                    cost: None,
                    currency: inp.currency.clone(),
                    status: DataCompletenessFlag::Bdk,
                    reason: "Missing quantity or unit price — treated as BDK, never zero.".into(),
                });
            }
        }
    }

    let completeness = if inputs.is_empty() || known_count == 0 {
        DataCompletenessFlag::Bdk
    } else if missing.is_empty() {
        DataCompletenessFlag::Complete
    } else {
        DataCompletenessFlag::Partial
    };

    let partial_known_sum = if known_count > 0 {
        Some(known_sum)
    } else {
        None
    };
    let complete_total_cost = if matches!(completeness, DataCompletenessFlag::Complete) {
        Some(known_sum)
    } else {
        None
    };

    let cost_per_kg_fe_recovered = match (complete_total_cost, fe_recovered_kg_per_ton) {
        (Some(total), Some(kg)) if kg.is_finite() && kg > 0.0 => Some(total / kg),
        _ => None,
    };

    RouteCostAssessment {
        route_id,
        currency: currency.into(),
        components: results,
        partial_known_sum,
        complete_total_cost,
        cost_per_kg_fe_recovered,
        completeness,
        missing_components: missing,
        note: "CAPEX, depreciation, NPV, IRR, and payback period are outside PRD V3.0 scope."
            .into(),
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RouteEnergyBaseline {
    pub route_id: RouteId,
    pub thermal_gj_per_ton: Option<f64>,
    pub equivalent_kwh_per_ton: Option<f64>,
    pub electrical_kwh_per_ton: Option<f64>,
    pub status: DataCompletenessFlag,
    pub label: String,
    pub note: String,
}

/// PRD V3.0 §9.4 — Theoretical scenario baselines cited in manuscript.
/// J1-L, J1-H, and J5 explicitly return `None` (`Bdk`), NEVER zero.
pub fn manuscript_energy_baselines() -> Vec<RouteEnergyBaseline> {
    vec![
        RouteEnergyBaseline {
            route_id: RouteId::J1L,
            thermal_gj_per_ton: None,
            equivalent_kwh_per_ton: None,
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Bdk,
            label: "BDK / NOT AVAILABLE".into(),
            note: "Specific energy data for J1-L not available in target manuscript.".into(),
        },
        RouteEnergyBaseline {
            route_id: RouteId::J1H,
            thermal_gj_per_ton: None,
            equivalent_kwh_per_ton: None,
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Bdk,
            label: "BDK / NOT AVAILABLE".into(),
            note: "Specific energy data for J1-H not available in target manuscript.".into(),
        },
        RouteEnergyBaseline {
            route_id: RouteId::J2,
            thermal_gj_per_ton: Some(0.42),
            equivalent_kwh_per_ton: Some(0.42 * GJ_TO_KWH),
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Partial,
            label: "Theoretical baseline scenario (NOT plant consumption)".into(),
            note: "Manuscript reference: 0.42 GJ/t (~117 kWh/t thermal eq.); H2 ~1.6 kg/t stoich. Audit system boundary before plant use.".into(),
        },
        RouteEnergyBaseline {
            route_id: RouteId::J3,
            thermal_gj_per_ton: Some(0.93),
            equivalent_kwh_per_ton: Some(0.93 * GJ_TO_KWH),
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Partial,
            label: "Theoretical baseline scenario (NOT plant consumption)".into(),
            note: "Manuscript reference: 0.93 GJ/t (~259 kWh/t thermal eq.); H2 ~14.3 kg/t stoich. Audit system boundary before plant use.".into(),
        },
        RouteEnergyBaseline {
            route_id: RouteId::J4,
            thermal_gj_per_ton: Some(2.09),
            equivalent_kwh_per_ton: Some(2.09 * GJ_TO_KWH),
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Partial,
            label: "Theoretical baseline scenario (NOT plant consumption)".into(),
            note: "Manuscript reference: 2.09 GJ/t (~581 kWh/t thermal eq.); C ~85 kg/t stoich. Na-salt auxiliary not included.".into(),
        },
        RouteEnergyBaseline {
            route_id: RouteId::J5,
            thermal_gj_per_ton: None,
            equivalent_kwh_per_ton: None,
            electrical_kwh_per_ton: None,
            status: DataCompletenessFlag::Bdk,
            label: "BDK / NOT AVAILABLE".into(),
            note: "Specific energy data for J5 not available in target manuscript.".into(),
        },
    ]
}
