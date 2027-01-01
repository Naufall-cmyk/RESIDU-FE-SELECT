import { ILLUSTRATIVE_MATERIALS } from "../data/illustrative";
import { detectRuntimeEnvironment } from "./backendClient";
import {
  dbExportMeasurementsCsv,
  type PersistedDataClass,
} from "./persistenceClient";

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function triggerCsvDownload(csvText: string, filename: string): void {
  const blob = new Blob([`\uFEFF${csvText}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildIllustrativeMaterialsCsv(): string {
  const header = [
    "sample_code",
    "name",
    "feed_type",
    "origin_site",
    "sample_date",
    "data_class",
    "backend_status",
    "provenance_id",
    "notes",
  ];
  const rows = ILLUSTRATIVE_MATERIALS.map((m) =>
    [
      m.code,
      m.name,
      m.feedType,
      m.originSite,
      m.sampleDate,
      "illustrative",
      m.backendStatus,
      m.provenanceId,
      m.notes,
    ]
      .map(escapeCsvCell)
      .join(","),
  );
  return [header.join(","), ...rows].join("\r\n");
}

export interface CsvExportOutcome {
  ok: boolean;
  filename?: string;
  rowCount?: number;
  message: string;
}

/**
 * Exports CSV cleanly in both Tauri Desktop (via Rust SQLite IPC) and
 * Browser Preview (clearly labeled `illustrative` layout mock only).
 */
export async function exportCsvByDataClass(
  dataClass: PersistedDataClass,
): Promise<CsvExportOutcome> {
  const env = detectRuntimeEnvironment();
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (dataClass === "illustrative" && !env.isTauriDesktop) {
    const csvText = buildIllustrativeMaterialsCsv();
    const filename = `residu-fe-select-illustrative-${dateStamp}.csv`;
    triggerCsvDownload(csvText, filename);
    return {
      ok: true,
      filename,
      rowCount: ILLUSTRATIVE_MATERIALS.length,
      message: `Exported ${ILLUSTRATIVE_MATERIALS.length} illustrative placeholder rows to ${filename}.`,
    };
  }

  if (!env.isTauriDesktop) {
    return {
      ok: false,
      message:
        `Exporting "${dataClass}" records requires the Tauri desktop runtime (local SQLite IPC). In browser preview, choose "Illustrative Layout Preview".`,
    };
  }

  try {
    const csvText = await dbExportMeasurementsCsv(dataClass);
    const lines = csvText.trim().split(/\r?\n/);
    const dataRows = Math.max(0, lines.length - 1);
    const filename = `residu-fe-select-${dataClass}-${dateStamp}.csv`;
    triggerCsvDownload(csvText, filename);

    if (dataRows === 0) {
      return {
        ok: true,
        filename,
        rowCount: 0,
        message: `Downloaded ${filename} (header only — no persisted "${dataClass}" measurements found yet).`,
      };
    }

    return {
      ok: true,
      filename,
      rowCount: dataRows,
      message: `Exported ${dataRows} "${dataClass}" measurement row(s) from SQLite to ${filename}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: `CSV export failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
