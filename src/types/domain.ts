export type PageId =
  | "overview"
  | "materials"
  | "decision"
  | "plant3d"
  | "scenarios"
  | "literature"
  | "settings";

export type ThemeMode = "dark" | "light";
export type Locale = "en" | "id";
export type MotionPreference = "system" | "reduced" | "full";
export type SidebarMode = "hover" | "expanded" | "collapsed";
export type DataOrigin = "illustrative" | "backend";
export type VerificationState = "verified" | "pending-review" | "illustrative" | "unverified";

export interface GlobalSettings {
  theme: ThemeMode;
  locale: Locale;
  motion: MotionPreference;
  sidebarMode: SidebarMode;
  compactTables: boolean;
  showIllustrativeBanners: boolean;
  unitDisplayPreset: "metric-si" | "metallurgical";
}

export interface ChartDataPoint {
  label: string;
  value: number;
  secondary?: number;
  unit?: string;
  note?: string;
}

export interface ChartSeriesPayload {
  id: string;
  title: string;
  subtitle?: string;
  unit: string;
  dataOrigin: DataOrigin;
  points: ChartDataPoint[];
}

export interface MetricItem {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  trend?: "up" | "down" | "neutral";
  dataOrigin: DataOrigin;
  hint?: string;
}

export interface ProvenanceSource {
  id: string;
  code: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  category: "hydrometallurgy" | "pyrometallurgy" | "standards" | "internal";
  doi?: string;
  verification: VerificationState;
  dataOrigin: DataOrigin;
  summary: string;
  boundModules: PageId[];
}

export interface MaterialRecord {
  id: string;
  code: string;
  name: string;
  feedType: "Red Mud" | "E-Waste Slag" | "Jarosite" | "Fly Ash" | "Mill Scale";
  originSite: string;
  moisturePct: string;
  feContentPct: string;
  alContentPct: string;
  phValue: string;
  sampleDate: string;
  backendStatus: "pending-rust-validation" | "queued" | "schema-draft";
  provenanceId: string;
  dataOrigin: DataOrigin;
  notes: string;
}

export interface MaterialDraftInput {
  code: string;
  name: string;
  feedType: MaterialRecord["feedType"];
  originSite: string;
  sampleDate: string;
  moisturePct: string;
  feContentPct: string;
  alContentPct: string;
  sio2ContentPct: string;
  phValue: string;
  bulkDensity: string;
  particleD50: string;
  provenanceId: string;
  notes: string;
}

export interface DecisionPathwaySlot {
  id: string;
  code: string;
  name: string;
  processClass: string;
  trlBand: string;
  criteriaWeightSlot: string;
  backendVerdict: "pending-rust" | "awaiting-input";
  requiredCommands: string[];
  citationId: string;
  dataOrigin: DataOrigin;
}

export interface PlantUnitSlot {
  id: string;
  tag: string;
  name: string;
  zone: string;
  stage: string;
  meshStatus: "not-loaded" | "awaiting-cad";
  telemetryBinding: string;
  description: string;
  citationId: string;
}

export interface ScenarioRecord {
  id: string;
  code: string;
  name: string;
  feedReference: string;
  pathwaySlot: string;
  solidLiquidRatio: string;
  temperatureTarget: string;
  residenceTime: string;
  backendRunStatus: "not-executed" | "queued-phase-2";
  dataOrigin: DataOrigin;
}

export interface BackendContractEntry {
  command: string;
  module: PageId;
  purpose: string;
  status: "planned" | "stubbed";
  phase: string;
}

export interface NavItemConfig {
  id: PageId;
  label: string;
  shortLabel: string;
  description: string;
  group: "core" | "analysis" | "system";
  accent?: "magenta" | "orange";
}
