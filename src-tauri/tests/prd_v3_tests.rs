use residu_fe_select_lib::domain::{
    ChemicalComposition7, EvidenceLevel, FeDepletionEvidence, IronBearingPhase, MeasurementStatus,
    PhaseObservation, ScRouteHistory, ScRouteType,
};
use residu_fe_select_lib::energy_cost::{
    CostComponentInput, DataCompletenessFlag, compute_sensible_heat_mj, compute_stoichiometry,
    evaluate_route_cost, manuscript_energy_baselines,
};
use residu_fe_select_lib::global_engine::{GlobalGateStatus, evaluate_global_gates};
use residu_fe_select_lib::route_engine::RouteId;
use residu_fe_select_lib::threshold_registry::{
    TransferabilitySensitivityInput, default_threshold_registry, evaluate_k3_k5_scenario,
};

fn verified_srwl() -> ScRouteHistory {
    ScRouteHistory {
        route: ScRouteType::SulfationRoastingWaterLeaching,
        verified: true,
        source_ref: "PROCESS-LOG-01".into(),
        sample_stage: Some("post-water-leach".into()),
        evidence_level: EvidenceLevel::High,
        note: None,
    }
}

#[test]
fn test_chemical_composition_7_tracks_missing_parameters() {
    let comp = ChemicalComposition7::default();
    let missing = comp.missing_parameters();
    assert_eq!(
        missing,
        vec!["Fe", "SiO2", "Al2O3", "Na2O", "CaO", "TiO2", "S"]
    );
}

#[test]
fn test_global_gates_g0_g2_g1_g3() {
    // G0 missing -> BDK & blocks recommendations
    let r_g0 = evaluate_global_gates("G0-MISS", None, None, &[]);
    assert_eq!(r_g0.g0_route_identification.status, GlobalGateStatus::Bdk);
    assert_eq!(r_g0.summary_status, GlobalGateStatus::Bdk);
    assert!(!r_g0.route_recommendations_allowed);

    // G2 strict domain restriction: non-sulfation route -> OUT OF DOMAIN
    let other_route = ScRouteHistory {
        route: ScRouteType::Other("direct_acid_leaching".into()),
        verified: true,
        source_ref: "LOG-02".into(),
        sample_stage: None,
        evidence_level: EvidenceLevel::High,
        note: None,
    };
    let r_g2 = evaluate_global_gates("G2-OUT", Some(&other_route), None, &[]);
    assert_eq!(
        r_g2.g2_domain_restriction.status,
        GlobalGateStatus::OutOfDomain
    );
    assert!(!r_g2.route_recommendations_allowed);

    // G1 confirmed depletion -> NOT FEED
    let dep = FeDepletionEvidence::ConfirmedDepleted {
        criterion_ref: "VAL-CRIT-01".into(),
        source_ref: "LAB-01".into(),
        evidence_level: EvidenceLevel::High,
    };
    let r_g1 = evaluate_global_gates("G1-DEP", Some(&verified_srwl()), Some(&dep), &[]);
    assert_eq!(r_g1.g1_feed_eligibility.status, GlobalGateStatus::NotFeed);
    assert!(!r_g1.route_recommendations_allowed);

    // G3 missing phase only marks that route as NotAnalyzed (not a global kill switch)
    let phases = vec![PhaseObservation {
        phase: IronBearingPhase::Magnetite,
        status: MeasurementStatus::Detected,
        detection_limit_wt_pct: Some(0.5),
        method: "XRD".into(),
        source_ref: "XRD-01".into(),
        evidence_level: EvidenceLevel::High,
        note: None,
    }];
    let r_g3 = evaluate_global_gates("G3-PART", Some(&verified_srwl()), None, &phases);
    assert!(r_g3.route_recommendations_allowed);
    assert!(!r_g3.final_feed_eligibility_confirmed);
    assert_eq!(r_g3.summary_status, GlobalGateStatus::FeedStatusUnknown);

    let j1l = r_g3
        .g3_phase_readiness
        .iter()
        .find(|p| p.route_id == RouteId::J1L)
        .unwrap();
    let j5 = r_g3
        .g3_phase_readiness
        .iter()
        .find(|p| p.route_id == RouteId::J5)
        .unwrap();
    assert_eq!(j1l.observed_status, MeasurementStatus::Detected);
    assert_eq!(j5.observed_status, MeasurementStatus::NotAnalyzed);
}

#[test]
fn test_threshold_registry_deactivates_legacy_cutoffs_and_k3_k5() {
    let reg = default_threshold_registry();
    assert!(
        reg.iter().all(|e| !e.active_as_decision_cutoff),
        "Legacy/scenario thresholds must NOT be active as universal decision cutoffs"
    );

    // K3 = 40/50/60°C & K5 = 15/20/25%
    let high = evaluate_k3_k5_scenario(&TransferabilitySensitivityInput {
        k3_limit_c: 50.0,
        k5_limit_pct: 20.0,
        observed_temp_delta_c: Some(42.0),
        observed_comp_delta_pct: Some(18.0),
    });
    assert_eq!(high.resulting_evidence_level, EvidenceLevel::High);

    let medium = evaluate_k3_k5_scenario(&TransferabilitySensitivityInput {
        k3_limit_c: 40.0,
        k5_limit_pct: 20.0,
        observed_temp_delta_c: Some(42.0),
        observed_comp_delta_pct: Some(18.0),
    });
    assert_eq!(medium.resulting_evidence_level, EvidenceLevel::Medium);

    let low = evaluate_k3_k5_scenario(&TransferabilitySensitivityInput {
        k3_limit_c: 40.0,
        k5_limit_pct: 15.0,
        observed_temp_delta_c: Some(65.0),
        observed_comp_delta_pct: Some(30.0),
    });
    assert_eq!(low.resulting_evidence_level, EvidenceLevel::Low);
}

#[test]
fn test_energy_stoichiometry_and_cost_bdk_rules() {
    // Zero/negative mass must be rejected
    assert!(compute_sensible_heat_mj(0.0, 0.85, 25.0, 500.0).is_err());
    assert!(compute_sensible_heat_mj(-10.0, 0.85, 25.0, 500.0).is_err());

    // Proportional scaling
    let q1 = compute_sensible_heat_mj(1000.0, 1.0, 25.0, 525.0).unwrap();
    let q2 = compute_sensible_heat_mj(2000.0, 1.0, 25.0, 525.0).unwrap();
    assert!((q1 - 500.0).abs() < 1e-9);
    assert!((q2 - 1000.0).abs() < 1e-9);

    // Stoichiometry differs cleanly between J2, J3, J4
    let j2 = compute_stoichiometry(RouteId::J2, 1.0, 40.0).unwrap();
    let j3 = compute_stoichiometry(RouteId::J3, 1.0, 40.0).unwrap();
    let j4 = compute_stoichiometry(RouteId::J4, 1.0, 40.0).unwrap();
    assert!((j3.stoichiometric_demand_kg / j2.stoichiometric_demand_kg - 9.0).abs() < 1e-6);
    assert_eq!(j4.reagent_name, "C");

    // J1-L, J1-H, J5 energy baselines must be BDK (None), never zero
    let baselines = manuscript_energy_baselines();
    for id in [RouteId::J1L, RouteId::J1H, RouteId::J5] {
        let b = baselines.iter().find(|x| x.route_id == id).unwrap();
        assert_eq!(b.status, DataCompletenessFlag::Bdk);
        assert!(b.thermal_gj_per_ton.is_none());
    }

    // Missing price -> Partial/BDK, never zero; missing recovery -> cost_per_kg_fe_recovered is None
    let cost = evaluate_route_cost(
        RouteId::J2,
        "USD",
        &[
            CostComponentInput {
                name: "Electricity".into(),
                quantity: Some(100.0),
                unit_price: Some(0.1),
                currency: "USD".into(),
                unit: "kWh".into(),
                effective_date: "2027-01-01".into(),
                source_ref: "TARIFF-ASSUMPTION".into(),
                is_assumption: true,
            },
            CostComponentInput {
                name: "H2".into(),
                quantity: Some(1.6),
                unit_price: None,
                currency: "USD".into(),
                unit: "kg".into(),
                effective_date: "2027-01-01".into(),
                source_ref: "MISSING".into(),
                is_assumption: true,
            },
        ],
        None,
    );
    assert_eq!(cost.completeness, DataCompletenessFlag::Partial);
    assert_eq!(cost.partial_known_sum, Some(10.0));
    assert!(cost.complete_total_cost.is_none());
    assert!(cost.cost_per_kg_fe_recovered.is_none());
}
