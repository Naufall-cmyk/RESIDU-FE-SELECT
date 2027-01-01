use residu_fe_select_lib::db::{
    CreateMeasurementRequest, CreateSampleRequest, CreateScenarioRequest, DataClass, Database,
    PersistenceError, Repository, UpdateSampleRequest, UpsertLiteratureRequest,
    UpsertMineralPhaseRequest, io, migrations,
};

#[test]
fn test_migrations_idempotent_and_sample_crud() {
    let db = Database::open_in_memory().expect("open in-memory db");
    db.with_conn(|conn| {
        let ver = migrations::run_migrations(conn)?;
        assert_eq!(ver, migrations::LATEST_SCHEMA_VERSION);

        let created = Repository::create_sample(
            conn,
            &CreateSampleRequest {
                sample_code: "RM-LAB-01".into(),
                name: "Lab Sample A".into(),
                origin_site: Some("Tuban Pilot".into()),
                data_class: DataClass::UserSample,
                sample_date: "2027-01-01".into(),
                notes: Some("Initial assay entry".into()),
            },
        )?;
        assert_eq!(created.sample_code, "RM-LAB-01");

        // Duplicate sample_code must be rejected cleanly
        let dup = Repository::create_sample(
            conn,
            &CreateSampleRequest {
                sample_code: "RM-LAB-01".into(),
                name: "Duplicate".into(),
                origin_site: None,
                data_class: DataClass::UserSample,
                sample_date: "2027-01-01".into(),
                notes: None,
            },
        );
        assert!(matches!(dup, Err(PersistenceError::DuplicateRecord { .. })));

        // Update works
        let updated = Repository::update_sample(
            conn,
            &UpdateSampleRequest {
                id: created.id.clone(),
                name: "Lab Sample A (Updated)".into(),
                origin_site: Some("Tuban Pilot".into()),
                sample_date: "2027-01-01".into(),
                notes: Some("Verified ID".into()),
            },
        )?;
        assert_eq!(updated.name, "Lab Sample A (Updated)");

        // Delete without confirmation must be blocked
        let blocked = Repository::delete_sample(conn, &created.id, false);
        assert!(matches!(
            blocked,
            Err(PersistenceError::ConfirmationRequired { .. })
        ));

        // Confirmed delete succeeds and writes audit trail
        Repository::delete_sample(conn, &created.id, true)?;
        assert!(Repository::list_samples(conn, None)?.is_empty());
        let audits = Repository::list_audit_records(conn, 10)?;
        assert!(audits.len() >= 3);
        Ok(())
    })
    .unwrap();
}

#[test]
fn test_foreign_key_enforcement_and_data_class_separation() {
    let db = Database::open_in_memory().unwrap();
    db.with_conn(|conn| {
        let user_sample = Repository::create_sample(
            conn,
            &CreateSampleRequest {
                sample_code: "USR-01".into(),
                name: "User Sample".into(),
                origin_site: None,
                data_class: DataClass::UserSample,
                sample_date: "2027-01-01".into(),
                notes: None,
            },
        )?;

        // Attempting to attach an `illustrative` measurement to a `user_sample` fails
        let mixed = Repository::add_measurement(
            conn,
            &CreateMeasurementRequest {
                sample_id: user_sample.id.clone(),
                parameter_key: "total_fe_xrf".into(),
                numeric_value: Some(33.5),
                text_value: None,
                unit: "wt% Fe".into(),
                method: "xrf".into(),
                data_origin: "test_fixture".into(),
                data_class: DataClass::Illustrative,
                recorded_date: "2027-01-01".into(),
                source_ref: "FIXTURE".into(),
                verification_status: "uncalibrated".into(),
            },
        );
        assert!(matches!(
            mixed,
            Err(PersistenceError::DataClassSeparationViolation { .. })
        ));

        // Valid user_sample measurement + mineral phase
        Repository::add_measurement(
            conn,
            &CreateMeasurementRequest {
                sample_id: user_sample.id.clone(),
                parameter_key: "total_fe_xrf".into(),
                numeric_value: Some(33.5),
                text_value: None,
                unit: "wt% Fe".into(),
                method: "xrf".into(),
                data_origin: "laboratory_measurement".into(),
                data_class: DataClass::UserSample,
                recorded_date: "2027-01-01".into(),
                source_ref: "LAB-CERT-01".into(),
                verification_status: "verified".into(),
            },
        )?;
        Repository::upsert_mineral_phase(
            conn,
            &UpsertMineralPhaseRequest {
                sample_id: user_sample.id.clone(),
                phase_name: "hematite".into(),
                phase_family: "oxide".into(),
                method: "xrd".into(),
                source_ref: "LAB-XRD-01".into(),
                recorded_date: "2027-01-01".into(),
            },
        )?;

        // Direct FK violation against nonexistent sample_id must fail
        let fk_err = Repository::upsert_mineral_phase(
            conn,
            &UpsertMineralPhaseRequest {
                sample_id: "nonexistent-sample".into(),
                phase_name: "goethite".into(),
                phase_family: "oxyhydroxide".into(),
                method: "xrd".into(),
                source_ref: "LAB-XRD-02".into(),
                recorded_date: "2027-01-01".into(),
            },
        );
        assert!(matches!(
            fk_err,
            Err(PersistenceError::ForeignKeyViolation { .. })
        ));

        // Cascade delete removes child measurements
        Repository::delete_sample(conn, &user_sample.id, true)?;
        assert!(Repository::list_measurements_for_sample(conn, &user_sample.id)?.is_empty());
        Ok(())
    })
    .unwrap();
}

#[test]
fn test_csv_import_validation_and_isolated_exports() {
    let db = Database::open_in_memory().unwrap();
    db.with_conn(|conn| {
        // Invalid CSV with bad data_class and non-numeric Fe
        let bad_csv = "\
sample_code,name,data_class,sample_date,parameter_key,value,unit,method,source_ref
S-BAD,Bad Sample,unknown_class,2027-01-01,total_fe_xrf,abc,wt% Fe,xrf,LAB-1";
        let report = io::import_measurements_csv(conn, bad_csv, true)?;
        assert!(!report.committed);
        assert_eq!(report.errors.len(), 2);
        assert!(Repository::list_samples(conn, None)?.is_empty());

        // Missing header column must return CsvParseError
        let missing_hdr = "sample_code,value\nS1,12.3";
        assert!(matches!(
            io::import_measurements_csv(conn, missing_hdr, true),
            Err(PersistenceError::CsvParseError { .. })
        ));

        // Valid CSV imports cleanly in one transaction
        let good_csv = "\
sample_code,name,data_class,sample_date,parameter_key,value,unit,method,source_ref
RM-USR-1,User Red Mud,user_sample,2027-01-01,total_fe_xrf,34.2,wt% Fe,xrf,LAB-REP-01
RM-ILL-1,Illustrative Demo,illustrative,2027-01-01,total_fe_xrf,29.0,wt% Fe,xrf,MOCK-01";
        let ok_report = io::import_measurements_csv(conn, good_csv, true)?;
        assert!(ok_report.committed);
        assert_eq!(ok_report.imported_samples, 2);
        assert_eq!(ok_report.imported_measurements, 2);

        // User CSV export must NOT include illustrative rows
        let user_csv = io::export_measurements_csv(conn, DataClass::UserSample)?;
        assert!(user_csv.contains("RM-USR-1"));
        assert!(!user_csv.contains("RM-ILL-1"));

        // User JSON export must NOT include illustrative rows
        let user_json = io::export_bundle_json(conn, DataClass::UserSample)?;
        assert!(user_json.contains("RM-USR-1"));
        assert!(!user_json.contains("RM-ILL-1"));
        Ok(())
    })
    .unwrap();
}

#[test]
fn test_scenarios_literature_settings_and_secret_guard() {
    let db = Database::open_in_memory().unwrap();
    db.with_conn(|conn| {
        let smp = Repository::create_sample(
            conn,
            &CreateSampleRequest {
                sample_code: "SCN-BASE".into(),
                name: "Scenario Base Sample".into(),
                origin_site: None,
                data_class: DataClass::UserSample,
                sample_date: "2027-01-01".into(),
                notes: None,
            },
        )?;

        let s1 = Repository::create_scenario(
            conn,
            &CreateScenarioRequest {
                code: "SCN-A".into(),
                name: "Baseline".into(),
                sample_id: smp.id.clone(),
                description: None,
                parameter_overrides_json: r#"{"p90_um": 74, "naoh_wt_pct": 15}"#.into(),
                data_class: DataClass::UserSample,
            },
        )?;
        let s2 = Repository::create_scenario(
            conn,
            &CreateScenarioRequest {
                code: "SCN-B".into(),
                name: "High NaOH Input".into(),
                sample_id: smp.id.clone(),
                description: None,
                parameter_overrides_json: r#"{"p90_um": 74, "naoh_wt_pct": 25}"#.into(),
                data_class: DataClass::UserSample,
            },
        )?;
        let diff = Repository::compare_scenarios(conn, &s1.id, &s2.id)?;
        assert!(diff.same_sample);
        assert_eq!(diff.changed_parameters.len(), 1);
        assert_eq!(diff.changed_parameters[0].key, "naoh_wt_pct");

        // Literature upsert with user summary
        Repository::upsert_literature(
            conn,
            &UpsertLiteratureRequest {
                code: "LIT-01".into(),
                citation_key: "Hassanzadeh2023a".into(),
                authors: "A. Hassanzadeh et al.".into(),
                year: 2023,
                title: "H2-reduced bauxite residue characterization".into(),
                venue: "Minerals".into(),
                doi: Some("10.3390/min13060728".into()),
                url: None,
                user_summary: Some("Highlights Na/Al/Ti Fe association limit.".into()),
                data_class: DataClass::Literature,
                verification_status: "literature_backed".into(),
            },
        )?;
        assert_eq!(
            Repository::list_literature(conn, Some(DataClass::Literature))?.len(),
            1
        );

        // Settings allow UI preferences and block secrets
        Repository::set_setting(conn, "theme", r#""dark""#)?;
        assert_eq!(
            Repository::get_setting(conn, "theme")?,
            Some(r#""dark""#.into())
        );
        let secret_err = Repository::set_setting(conn, "openai_api_key", r#""sk-test""#);
        assert!(matches!(
            secret_err,
            Err(PersistenceError::ValidationError { .. })
        ));
        Ok(())
    })
    .unwrap();
}

#[test]
fn test_sqlite_backup_and_confirmed_restore() {
    let tmp = std::env::temp_dir().join("residu_fe_select_db_test");
    let _ = std::fs::remove_dir_all(&tmp);
    let live_path = tmp.join("live.sqlite");
    let backup_path = tmp.join("backup.sqlite");

    let db = Database::open_file(&live_path).expect("open live file db");
    db.with_conn(|conn| {
        Repository::create_sample(
            conn,
            &CreateSampleRequest {
                sample_code: "BK-01".into(),
                name: "Backup Sample".into(),
                origin_site: None,
                data_class: DataClass::UserSample,
                sample_date: "2027-01-01".into(),
                notes: None,
            },
        )?;
        Ok(())
    })
    .unwrap();

    db.backup_to(&backup_path).expect("backup should succeed");
    assert!(backup_path.exists());

    // Restore without confirmation must fail
    assert!(matches!(
        db.restore_from(&backup_path, false),
        Err(PersistenceError::ConfirmationRequired { .. })
    ));

    // Delete sample, then restore from backup with confirmation
    db.with_conn(|conn| {
        let s = Repository::list_samples(conn, None)?;
        Repository::delete_sample(conn, &s[0].id, true)?;
        assert!(Repository::list_samples(conn, None)?.is_empty());
        Ok(())
    })
    .unwrap();

    db.restore_from(&backup_path, true)
        .expect("confirmed restore");
    db.with_conn(|conn| {
        let restored = Repository::list_samples(conn, None)?;
        assert_eq!(restored.len(), 1);
        assert_eq!(restored[0].sample_code, "BK-01");
        Ok(())
    })
    .unwrap();

    let _ = std::fs::remove_dir_all(&tmp);
}
