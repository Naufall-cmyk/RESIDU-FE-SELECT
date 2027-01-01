import { invoke } from "@tauri-apps/api/core";
import { detectRuntimeEnvironment } from "./backendClient";

/**
 * Typed frontend gateway to the Rust/Tauri SQLite persistence layer.
 * Zero SQL queries live in the frontend; all validation, transactions,
 * foreign-key integrity, and `data_class` separation execute in Rust.
 */

export type PersistedDataClass = "user_sample" | "literature" | "illustrative";

export interface CreateSamplePayload {
  sample_code: string;
  name: string;
  origin_site?: string | null;
  data_class: PersistedDataClass;
  sample_date: string;
  notes?: string | null;
}

export interface MaterialSampleRecord extends CreateSamplePayload {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface CsvRowError {
  row_number: number;
  field: string;
  message: string;
}

export interface CsvImportReport {
  total_rows: number;
  valid_rows: number;
  imported_samples: number;
  imported_measurements: number;
  errors: CsvRowError[];
  committed: boolean;
}

export interface ScenarioComparisonDiff {
  scenario_a_code: string;
  scenario_b_code: string;
  same_sample: boolean;
  sample_a_id: string;
  sample_b_id: string;
  changed_parameters: {
    key: string;
    value_a: string | null;
    value_b: string | null;
  }[];
  note: string;
}

function ensureTauriIpc() {
  if (!detectRuntimeEnvironment().isTauriDesktop) {
    throw new Error(
      "Local SQLite persistence requires the Tauri desktop runtime.",
    );
  }
}

export async function dbListSamples(
  dataClass?: PersistedDataClass,
): Promise<MaterialSampleRecord[]> {
  ensureTauriIpc();
  return invoke("db_list_samples", { dataClass: dataClass ?? null });
}

export async function dbCreateSample(
  req: CreateSamplePayload,
): Promise<MaterialSampleRecord> {
  ensureTauriIpc();
  return invoke("db_create_sample", { req });
}

export async function dbDeleteSample(
  id: string,
  confirmed: boolean,
): Promise<void> {
  ensureTauriIpc();
  return invoke("db_delete_sample", { id, confirmed });
}

export async function dbImportMeasurementsCsv(
  csvText: string,
  commit: boolean,
): Promise<CsvImportReport> {
  ensureTauriIpc();
  return invoke("db_import_measurements_csv", { csvText, commit });
}

export async function dbExportMeasurementsCsv(
  dataClass: PersistedDataClass,
): Promise<string> {
  ensureTauriIpc();
  return invoke("db_export_measurements_csv", { dataClass });
}

export async function dbExportBundleJson(
  dataClass: PersistedDataClass,
): Promise<string> {
  ensureTauriIpc();
  return invoke("db_export_bundle_json", { dataClass });
}

export async function dbCompareScenarios(
  idA: string,
  idB: string,
): Promise<ScenarioComparisonDiff> {
  ensureTauriIpc();
  return invoke("db_compare_scenarios", { idA, idB });
}

export async function dbSetSetting(
  key: string,
  valueJson: string,
): Promise<void> {
  ensureTauriIpc();
  return invoke("db_set_setting", { key, valueJson });
}

export async function dbGetSetting(key: string): Promise<string | null> {
  ensureTauriIpc();
  return invoke("db_get_setting", { key });
}

export async function dbBackup(destPath: string): Promise<string> {
  ensureTauriIpc();
  return invoke("db_backup", { destPath });
}

export async function dbRestore(
  backupPath: string,
  confirmed: boolean,
): Promise<void> {
  ensureTauriIpc();
  return invoke("db_restore", { backupPath, confirmed });
}
