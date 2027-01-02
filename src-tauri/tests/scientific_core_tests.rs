use residu_fe_select_lib::classification_engine::{
    ClassificationRuleSet, DataCompleteness, MaterialClass, classify_material,
};
use residu_fe_select_lib::domain::{
    DataOrigin, IronBearingPhase, LiberationObservation, LiteratureRegistry,
    MaterialCharacterizationInput, MeasuredValue, MeasurementMethod, ProcessingHistory,
    ScientificCoreError, SulfateRoastingRecord, Unit, VerificationStatus,
};
use residu_fe_select_lib::route_engine::{
    ConfidenceLevel, RouteId, RouteRuleSet, RouteStatus, evaluate_recovery_routes,
};

const FIXTURE_DATE: &str = "2026-12-31";

fn fe_meas(val: f64, source: &str) -> MeasuredValue<f64> {
    MeasuredValue::new(
        val,
        Unit::WtPercentFe,
        MeasurementMethod::Xrf,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        source,
    )
}

fn xrd_meas(phases: Vec<IronBearingPhase>, source: &str) -> MeasuredValue<Vec<IronBearingPhase>> {
    MeasuredValue::new(
        phases,
        Unit::DimensionlessRatio,
        MeasurementMethod::Xrd,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        source,
    )
}

fn p90_meas(val: f64, source: &str) -> MeasuredValue<f64> {
    MeasuredValue::new(
        val,
        Unit::Micrometer,
        MeasurementMethod::LaserDiffraction,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        source,
    )
}

fn lib_meas(obs: LiberationObservation, source: &str) -> MeasuredValue<LiberationObservation> {
    MeasuredValue::new(
        obs,
        Unit::DimensionlessRatio,
        MeasurementMethod::SemEds,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        source,
    )
}

fn roast_temp(val: f64, source: &str) -> MeasuredValue<f64> {
    MeasuredValue::new(
        val,
        Unit::Celsius,
        MeasurementMethod::ProcessLog,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        source,
    )
}

/// Constructs structural/boundary validation fixtures S1–S8.
///
/// IMPORTANT: Every fixture is labeled `DataOrigin::TestFixture` and uses
/// boundary-relative values derived strictly from Table 1 of the attached
/// project paper (*MetalFest ITB 2027*). They are software validation inputs
/// and do NOT claim measured metallurgical outcomes.
fn build_s1_to_s8_fixtures() -> Vec<(&'static str, &'static str, MaterialCharacterizationInput)> {
    vec![
        (
            "S1",
            "Complete in-window oxide/oxyhydroxide fixture, P90 <= 74 µm, liberation confirmed",
            MaterialCharacterizationInput {
                sample_id: "S1".into(),
                label: Some("Validation fixture: complete Class I structure".into()),
                total_fe_xrf: Some(fe_meas(34.0, "FIXTURE-S1-BOUNDARY")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite, IronBearingPhase::Magnetite],
                    "FIXTURE-S1-BOUNDARY",
                )),
                p90_um: Some(p90_meas(70.0, "FIXTURE-S1-NEAR-P90-74")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::LiberatedConfirmed,
                    "FIXTURE-S1-QUALITATIVE",
                )),
                processing_history: Some(ProcessingHistory {
                    sulfate_roasting: Some(SulfateRoastingRecord {
                        performed: true,
                        temperature: Some(roast_temp(750.0, "FIXTURE-S1-ROAST")),
                        reagent_note: Some("Structural ammonium sulfate fixture".into()),
                    }),
                    ..Default::default()
                }),
            },
        ),
        (
            "S2",
            "Coarse particle size P90 > 74 µm fixture (pretreatment needed -> Class II)",
            MaterialCharacterizationInput {
                sample_id: "S2".into(),
                label: Some("Validation fixture: P90 above 74 µm".into()),
                total_fe_xrf: Some(fe_meas(35.0, "FIXTURE-S2-BOUNDARY")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite],
                    "FIXTURE-S2-BOUNDARY",
                )),
                p90_um: Some(p90_meas(95.0, "FIXTURE-S2-ABOVE-74")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::LiberatedConfirmed,
                    "FIXTURE-S2-QUALITATIVE",
                )),
                processing_history: None,
            },
        ),
        (
            "S3",
            "Missing optional liberation & P90 fixture (caps at Class II)",
            MaterialCharacterizationInput {
                sample_id: "S3".into(),
                label: Some("Validation fixture: missing optional parameters".into()),
                total_fe_xrf: Some(fe_meas(32.0, "FIXTURE-S3-BOUNDARY")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Goethite],
                    "FIXTURE-S3-BOUNDARY",
                )),
                p90_um: None,
                fe_liberation: None,
                processing_history: None,
            },
        ),
        (
            "S4",
            "Non-oxide Fe phase present fixture (sulfate/jarosite -> Class III)",
            MaterialCharacterizationInput {
                sample_id: "S4".into(),
                label: Some("Validation fixture: non-oxide Fe phase".into()),
                total_fe_xrf: Some(fe_meas(30.0, "FIXTURE-S4-BOUNDARY")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite, IronBearingPhase::Jarosite],
                    "FIXTURE-S4-NON-OXIDE",
                )),
                p90_um: Some(p90_meas(60.0, "FIXTURE-S4-P90")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::LiberatedConfirmed,
                    "FIXTURE-S4-QUALITATIVE",
                )),
                processing_history: None,
            },
        ),
        (
            "S5",
            "Dominant Na/Al/Ti Fe association fixture (-> Class III)",
            MaterialCharacterizationInput {
                sample_id: "S5".into(),
                label: Some("Validation fixture: dominant matrix association".into()),
                total_fe_xrf: Some(fe_meas(36.0, "FIXTURE-S5-BOUNDARY")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite],
                    "FIXTURE-S5-OXIDE",
                )),
                p90_um: Some(p90_meas(60.0, "FIXTURE-S5-P90")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::DominantAssociation,
                    "FIXTURE-S5-ASSOC",
                )),
                processing_history: None,
            },
        ),
        (
            "S6",
            "Incomplete required data fixture (missing XRF -> BDK)",
            MaterialCharacterizationInput {
                sample_id: "S6".into(),
                label: Some("Validation fixture: missing required XRF".into()),
                total_fe_xrf: None,
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite],
                    "FIXTURE-S6-XRD",
                )),
                p90_um: Some(p90_meas(65.0, "FIXTURE-S6-P90")),
                fe_liberation: None,
                processing_history: None,
            },
        ),
        (
            "S7",
            "Total Fe outside literature window [19.8, 48.2] wt% fixture (-> BDK)",
            MaterialCharacterizationInput {
                sample_id: "S7".into(),
                label: Some("Validation fixture: Fe above upper window".into()),
                total_fe_xrf: Some(fe_meas(50.5, "FIXTURE-S7-ABOVE-MAX")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Hematite],
                    "FIXTURE-S7-XRD",
                )),
                p90_um: Some(p90_meas(65.0, "FIXTURE-S7-P90")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::LiberatedConfirmed,
                    "FIXTURE-S7-QUALITATIVE",
                )),
                processing_history: None,
            },
        ),
        (
            "S8",
            "Complete goethite + magnetite near-threshold roasting fixture (Class I)",
            MaterialCharacterizationInput {
                sample_id: "S8".into(),
                label: Some("Validation fixture: near-threshold 700 °C & Fe window".into()),
                total_fe_xrf: Some(fe_meas(45.0, "FIXTURE-S8-NEAR-MAX")),
                fe_bearing_phases_xrd: Some(xrd_meas(
                    vec![IronBearingPhase::Goethite, IronBearingPhase::Magnetite],
                    "FIXTURE-S8-XRD",
                )),
                p90_um: Some(p90_meas(68.0, "FIXTURE-S8-P90")),
                fe_liberation: Some(lib_meas(
                    LiberationObservation::LiberatedConfirmed,
                    "FIXTURE-S8-QUALITATIVE",
                )),
                processing_history: Some(ProcessingHistory {
                    sulfate_roasting: Some(SulfateRoastingRecord {
                        performed: true,
                        temperature: Some(roast_temp(710.0, "FIXTURE-S8-ROAST")),
                        reagent_note: Some("Near 700 °C decomposition point".into()),
                    }),
                    ..Default::default()
                }),
            },
        ),
    ]
}

#[test]
fn test_strict_validation_errors() {
    // Empty sample_id
    let mut bad = build_s1_to_s8_fixtures()[0].2.clone();
    bad.sample_id = "   ".into();
    assert!(matches!(
        bad.validate(),
        Err(ScientificCoreError::EmptySampleId)
    ));

    // NaN Fe value
    let mut bad_nan = build_s1_to_s8_fixtures()[0].2.clone();
    bad_nan.total_fe_xrf.as_mut().unwrap().value = f64::NAN;
    assert!(matches!(
        bad_nan.validate(),
        Err(ScientificCoreError::InvalidNumericValue { .. })
    ));

    // Incompatible unit on total_fe_xrf
    let mut bad_unit = build_s1_to_s8_fixtures()[0].2.clone();
    bad_unit.total_fe_xrf.as_mut().unwrap().unit = Unit::WtPercentFe2O3;
    assert!(matches!(
        bad_unit.validate(),
        Err(ScientificCoreError::IncompatibleUnit { .. })
    ));

    // Missing provenance source_ref
    let mut bad_prov = build_s1_to_s8_fixtures()[0].2.clone();
    bad_prov.p90_um.as_mut().unwrap().source_ref = "".into();
    assert!(matches!(
        bad_prov.validate(),
        Err(ScientificCoreError::MissingProvenance { .. })
    ));

    // Out of physical bounds (> 100 wt%)
    let mut bad_bounds = build_s1_to_s8_fixtures()[0].2.clone();
    bad_bounds.total_fe_xrf.as_mut().unwrap().value = 105.0;
    assert!(matches!(
        bad_bounds.validate(),
        Err(ScientificCoreError::OutOfPhysicalBounds { .. })
    ));

    // Invalid date format
    let mut bad_date = build_s1_to_s8_fixtures()[0].2.clone();
    bad_date.total_fe_xrf.as_mut().unwrap().recorded_date = "31/12/2026".into();
    assert!(matches!(
        bad_date.validate(),
        Err(ScientificCoreError::InvalidDateFormat { .. })
    ));
}

#[test]
fn test_classification_engine_s1_to_s8_fixtures() {
    let rules = ClassificationRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();
    let fixtures = build_s1_to_s8_fixtures();

    let expected = [
        ("S1", MaterialClass::ClassI, DataCompleteness::High),
        ("S2", MaterialClass::ClassII, DataCompleteness::Medium),
        ("S3", MaterialClass::ClassII, DataCompleteness::Medium),
        ("S4", MaterialClass::ClassIII, DataCompleteness::Medium),
        ("S5", MaterialClass::ClassIII, DataCompleteness::Medium),
        ("S6", MaterialClass::Bdk, DataCompleteness::Low),
        ("S7", MaterialClass::Bdk, DataCompleteness::Medium),
        ("S8", MaterialClass::ClassI, DataCompleteness::High),
    ];

    for ((id, desc, input), (exp_id, exp_class, exp_comp)) in fixtures.iter().zip(expected.iter()) {
        assert_eq!(id, exp_id);
        let res = classify_material(input, &rules, &registry).expect(desc);
        assert_eq!(
            res.material_class, *exp_class,
            "Fixture {id} ({desc}) produced unexpected class"
        );
        assert_eq!(
            res.completeness, *exp_comp,
            "Fixture {id} completeness mismatch"
        );
        assert!(
            !res.uncalibrated_or_unverified_rules.is_empty(),
            "Uncalibrated/unverified rules must be surfaced transparently"
        );
        // Verify JSON serializability for Tauri IPC
        let json = serde_json::to_string(&res).expect("IPC serialization");
        assert!(json.contains("material_classification_engine"));
    }
}

#[test]
fn test_missing_sulfate_roast_temp_and_low_temp_yield_class_ii() {
    let rules = ClassificationRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();

    let mut missing_temp = build_s1_to_s8_fixtures()[0].2.clone();
    missing_temp
        .processing_history
        .as_mut()
        .unwrap()
        .sulfate_roasting = Some(SulfateRoastingRecord {
        performed: true,
        temperature: None,
        reagent_note: Some("Temp not recorded".into()),
    });
    let res = classify_material(&missing_temp, &rules, &registry).unwrap();
    assert_eq!(res.material_class, MaterialClass::ClassII);
    assert!(
        res.missing_optional_fields
            .contains(&"processing_history.sulfate_roasting.temperature".to_string())
    );

    let mut low_temp = build_s1_to_s8_fixtures()[0].2.clone();
    low_temp
        .processing_history
        .as_mut()
        .unwrap()
        .sulfate_roasting = Some(SulfateRoastingRecord {
        performed: true,
        temperature: Some(roast_temp(650.0, "FIXTURE-LOW-ROAST")),
        reagent_note: None,
    });
    let res_low = classify_material(&low_temp, &rules, &registry).unwrap();
    assert_eq!(res_low.material_class, MaterialClass::ClassII);
}

#[test]
fn test_route_engine_six_routes_and_unverified_blocks_final_rec() {
    let rules = RouteRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();

    // S8 has magnetite + goethite + in-window Fe + liberation confirmed
    let s8 = &build_s1_to_s8_fixtures()[7].2;
    let res = evaluate_recovery_routes(s8, &rules, &registry).unwrap();

    assert_eq!(res.assessments.len(), 6);
    // Critical: uncalibrated/unverified rules MUST block final recommended route
    assert_eq!(res.final_recommended_route, None);
    assert!(res.final_recommendation_blocked_reason.is_some());
    assert!(!res.uncalibrated_criteria.is_empty());

    let find = |id: RouteId| res.assessments.iter().find(|a| a.route_id == id).unwrap();
    assert_eq!(find(RouteId::J1L).status, RouteStatus::Candidate);
    assert_eq!(find(RouteId::J1H).status, RouteStatus::Conditional);
    assert_eq!(find(RouteId::J2).status, RouteStatus::TestPriority);
    // J3 capped at ConditionalTest because metallization != separability / NeedsVerification
    assert_eq!(find(RouteId::J3).status, RouteStatus::ConditionalTest);
    assert_eq!(find(RouteId::J4).status, RouteStatus::TestPriority);
    // J5 capped at ConditionalTest because numeric goethite cutoff is Uncalibrated
    assert_eq!(find(RouteId::J5).status, RouteStatus::ConditionalTest);
    assert_eq!(
        find(RouteId::J5).verification_status,
        VerificationStatus::Uncalibrated
    );

    // Every route must carry evidence & DOI traceability
    for route in &res.assessments {
        assert!(!route.reasons.is_empty());
        assert!(!route.evidence.is_empty());
        assert!(route.evidence.iter().all(|e| e.doi.is_some()));
    }

    // S6 (missing XRF) -> CannotEvaluate on J2/J3/J4, while phase-dependent J1/J5 routes remain independently screened.
    // Proves route engine evaluates directly from raw parameters, NOT material class!
    let s6 = &build_s1_to_s8_fixtures()[5].2;
    let res_s6 = evaluate_recovery_routes(s6, &rules, &registry).unwrap();
    let find_s6 = |id: RouteId| {
        res_s6
            .assessments
            .iter()
            .find(|a| a.route_id == id)
            .unwrap()
    };
    assert_eq!(find_s6(RouteId::J1L).status, RouteStatus::NotEligible);
    assert_eq!(find_s6(RouteId::J1H).status, RouteStatus::Conditional);
    assert_eq!(find_s6(RouteId::J2).status, RouteStatus::CannotEvaluate);
    assert_eq!(
        find_s6(RouteId::J2).confidence,
        ConfidenceLevel::InsufficientEvidence
    );
    assert_eq!(find_s6(RouteId::J3).status, RouteStatus::CannotEvaluate);
    assert_eq!(find_s6(RouteId::J4).status, RouteStatus::CannotEvaluate);
    assert_eq!(find_s6(RouteId::J5).status, RouteStatus::NotRecommended);

    // High NaOH (> 20 wt%) must emit process risk note on J2
    let mut high_naoh = s8.clone();
    high_naoh.processing_history.as_mut().unwrap().naoh_wt_pct = Some(MeasuredValue::new(
        25.0,
        Unit::PercentWeight,
        MeasurementMethod::ProcessLog,
        DataOrigin::TestFixture,
        FIXTURE_DATE,
        "FIXTURE-NAOH-25",
    ));
    let res_naoh = evaluate_recovery_routes(&high_naoh, &rules, &registry).unwrap();
    let j2 = res_naoh
        .assessments
        .iter()
        .find(|a| a.route_id == RouteId::J2)
        .unwrap();
    assert!(j2.process_risks.iter().any(|r| r.contains("25.0 wt%")));

    // IPC round-trip serialization check
    let json = serde_json::to_string(&res).expect("route eval IPC JSON");
    assert!(json.contains("recovery_route_evaluation_engine"));
}

#[test]
fn test_engine_isolation_class_never_dictates_route() {
    let cls_rules = ClassificationRuleSet::project_literature_defaults();
    let rte_rules = RouteRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();

    // Two inputs that differ ONLY in whether liberation is confirmed vs dominant association
    // yield different MaterialClass values (Class I vs Class III), while J1, J2, J4, J5
    // depend strictly on raw XRF/XRD parameters and remain completely unchanged.
    let s1 = &build_s1_to_s8_fixtures()[0].2;
    let mut s1_assoc = s1.clone();
    s1_assoc.fe_liberation = Some(lib_meas(
        LiberationObservation::DominantAssociation,
        "FIXTURE-ISOLATION-ASSOC",
    ));

    let snapshot_before = s1.clone();
    let cls_a = classify_material(s1, &cls_rules, &registry).unwrap();
    let cls_b = classify_material(&s1_assoc, &cls_rules, &registry).unwrap();
    assert_eq!(cls_a.material_class, MaterialClass::ClassI);
    assert_eq!(cls_b.material_class, MaterialClass::ClassIII);

    let rte_a = evaluate_recovery_routes(s1, &rte_rules, &registry).unwrap();
    let rte_b = evaluate_recovery_routes(&s1_assoc, &rte_rules, &registry).unwrap();

    // Neither engine mutated input
    assert_eq!(s1, &snapshot_before);

    // Calling classification engine did not alter J1, J2, J4, J5 statuses
    for route_id in [
        RouteId::J1L,
        RouteId::J1H,
        RouteId::J2,
        RouteId::J4,
        RouteId::J5,
    ] {
        let sa = rte_a
            .assessments
            .iter()
            .find(|a| a.route_id == route_id)
            .unwrap()
            .status;
        let sb = rte_b
            .assessments
            .iter()
            .find(|a| a.route_id == route_id)
            .unwrap()
            .status;
        assert_eq!(
            sa, sb,
            "Route {route_id:?} unexpectedly depended on MaterialClass"
        );
    }
    // J3 changes solely because its OWN liberation criterion changed — not because of MaterialClass!
    let j3_a = rte_a
        .assessments
        .iter()
        .find(|a| a.route_id == RouteId::J3)
        .unwrap()
        .status;
    let j3_b = rte_b
        .assessments
        .iter()
        .find(|a| a.route_id == RouteId::J3)
        .unwrap()
        .status;
    assert_eq!(j3_a, RouteStatus::ConditionalTest);
    assert_eq!(j3_b, RouteStatus::NotRecommended);

    // Verify source code lines (excluding comments) never import or reference the sibling engine.
    let cls_code: String = include_str!("../src/classification_engine/mod.rs")
        .lines()
        .filter(|l| !l.trim_start().starts_with("//"))
        .collect::<Vec<_>>()
        .join("\n");
    let rte_code: String = include_str!("../src/route_engine/mod.rs")
        .lines()
        .filter(|l| !l.trim_start().starts_with("//"))
        .collect::<Vec<_>>()
        .join("\n");
    assert!(!cls_code.contains("route_engine"));
    assert!(!rte_code.contains("classification_engine"));
    assert!(!rte_code.contains("MaterialClass"));
}

#[test]
fn test_1000_permutations_order_invariance() {
    let cls_rules = ClassificationRuleSet::project_literature_defaults();
    let rte_rules = RouteRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();

    let base_phases = vec![
        IronBearingPhase::Hematite,
        IronBearingPhase::Magnetite,
        IronBearingPhase::Goethite,
        IronBearingPhase::Lepidocrocite,
    ];
    let base_input = MaterialCharacterizationInput {
        sample_id: "PERM-BASE".into(),
        label: Some("1000-permutation invariance fixture".into()),
        total_fe_xrf: Some(fe_meas(38.5, "FIXTURE-PERM")),
        fe_bearing_phases_xrd: Some(xrd_meas(base_phases.clone(), "FIXTURE-PERM")),
        p90_um: Some(p90_meas(68.0, "FIXTURE-PERM")),
        fe_liberation: Some(lib_meas(
            LiberationObservation::LiberatedConfirmed,
            "FIXTURE-PERM",
        )),
        processing_history: None,
    };

    let ref_cls = classify_material(&base_input, &cls_rules, &registry).unwrap();
    let ref_rte = evaluate_recovery_routes(&base_input, &rte_rules, &registry).unwrap();

    // Deterministic SplitMix64 PRNG for reproducible Fisher–Yates shuffles (no external crate)
    let mut seed: u64 = 0x5EED_F35E_1EC7_2026;
    let mut next_u64 = || -> u64 {
        seed = seed.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = seed;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    };

    for i in 0..1000 {
        let mut shuffled = base_phases.clone();
        for idx in (1..shuffled.len()).rev() {
            let j = (next_u64() as usize) % (idx + 1);
            shuffled.swap(idx, j);
        }
        let mut candidate = base_input.clone();
        candidate.fe_bearing_phases_xrd.as_mut().unwrap().value = shuffled;

        let cls = classify_material(&candidate, &cls_rules, &registry).unwrap();
        let rte = evaluate_recovery_routes(&candidate, &rte_rules, &registry).unwrap();

        assert_eq!(
            cls.material_class, ref_cls.material_class,
            "permutation {i} changed class"
        );
        assert_eq!(
            cls.criterion_checks, ref_cls.criterion_checks,
            "permutation {i} changed checks"
        );
        assert_eq!(
            rte.assessments, ref_rte.assessments,
            "permutation {i} changed routes"
        );
    }
}

#[test]
fn test_sensitivity_plus_minus_10_pct_across_64_cases() {
    let base_rules = ClassificationRuleSet::project_literature_defaults();
    let registry = LiteratureRegistry::project_paper_defaults();
    let fixtures = build_s1_to_s8_fixtures();

    let axes = ["fe_min", "fe_max", "p90_max", "roast_temp_min"];
    let factors = [0.9_f64, 1.1_f64];

    let mut total_cases = 0usize;
    let mut changed_cases = 0usize;
    let mut change_log = Vec::new();

    for (id, _desc, input) in &fixtures {
        let base_class = classify_material(input, &base_rules, &registry)
            .unwrap()
            .material_class;

        for axis in axes {
            for factor in factors {
                let mut perturbed = base_rules.clone();
                match axis {
                    "fe_min" => {
                        perturbed.fe_min_wt_pct.value =
                            perturbed.fe_min_wt_pct.value.map(|v| v * factor);
                    }
                    "fe_max" => {
                        perturbed.fe_max_wt_pct.value =
                            perturbed.fe_max_wt_pct.value.map(|v| v * factor);
                    }
                    "p90_max" => {
                        perturbed.p90_max_um.value = perturbed.p90_max_um.value.map(|v| v * factor);
                    }
                    "roast_temp_min" => {
                        perturbed.sulfate_roast_min_temp_c.value =
                            perturbed.sulfate_roast_min_temp_c.value.map(|v| v * factor);
                    }
                    _ => unreachable!(),
                }
                let new_class = classify_material(input, &perturbed, &registry)
                    .unwrap()
                    .material_class;
                total_cases += 1;
                if new_class != base_class {
                    changed_cases += 1;
                    change_log.push(format!(
                        "{id} | {axis} x{factor:.1}: {base_class:?} -> {new_class:?}"
                    ));
                }
            }
        }
    }

    assert_eq!(total_cases, 64);
    println!(
        "ACTUAL Rust sensitivity result: {changed_cases}/{total_cases} cases changed class:\n{}",
        change_log.join("\n")
    );
}
