/**
 * Shared conceptual 3D plant layout model for RESIDU-FE SELECT 2.0.
 *
 * SCIENTIFIC BOUNDARY:
 * - Spatial coordinates, dimensions, and animation speeds are strictly
 *   ILLUSTRATIVE layout values for visual orientation only.
 * - NO invented operating parameters (temperature, flowrate, pressure,
 *   reagent dosage, residence time, recovery, or energy consumption).
 * - Official J1–J5 route definitions match the Rust backend (`route_engine`).
 */

export type RouteKey = "J1" | "J2" | "J3" | "J4" | "J5";
export type StreamKind = "feed" | "intermediate" | "product" | "waste";
export type UnitGeometryKind =
  | "hopper"
  | "mill"
  | "separator"
  | "reactor"
  | "kiln"
  | "autoclave"
  | "thickener"
  | "storage";

export type DataAvailabilityStatus =
  | "literature_referenced"
  | "needs_verification"
  | "uncalibrated"
  | "not_available";

export const PROCEDURAL_MODEL_METADATA = {
  representation: "illustrative",
  origin: "procedural",
  license: "Project-created; no external 3D asset or third-party license",
} as const;

export interface PlantUnitSpec {
  id: string;
  tag: string;
  name: string;
  zone: string;
  conceptualFunction: string;
  geometry: UnitGeometryKind;
  /** Illustrative layout coordinates in meters (not engineering CAD). */
  position: [number, number, number];
  size: [number, number, number];
  inputs: string[];
  outputs: string[];
  routes: RouteKey[];
  dataStatus: DataAvailabilityStatus;
  evidenceNote: string;
  sourceRef: string;
  /** Explicitly separates literature reference from illustrative layout. */
  evidenceKind: "literature" | "illustrative";
}

export interface ProcessStreamSpec {
  id: string;
  label: string;
  kind: StreamKind;
  routes: RouteKey[];
  fromUnitId: string;
  toUnitId: string;
  waypoints: [number, number, number][];
}

export interface RouteDefinition {
  id: RouteKey;
  code: string;
  name: string;
  shortName: string;
  summary: string;
  activeUnitIds: string[];
  sourceRefs: string[];
  evidenceStatus: DataAvailabilityStatus;
  evidenceNote: string;
}

export const STREAM_LEGEND: Record<
  StreamKind,
  { label: string; color: string; description: string }
> = {
  feed: {
    label: "Feed Stream",
    color: "#ff9a55",
    description: "Incoming post-Sc-recovery residue feed (illustrative path).",
  },
  intermediate: {
    label: "Intermediate Stream",
    color: "#d94a9b",
    description: "Conditioned, reduced, or converted material between units.",
  },
  product: {
    label: "Product Stream",
    color: "#65c995",
    description: "Fe-rich magnetic concentrate routed to product storage.",
  },
  waste: {
    label: "Waste / Tailings Stream",
    color: "#e87991",
    description: "Non-magnetic or spent solid/liquid residue routed to handling bay.",
  },
};

export const ROUTE_DEFINITIONS: RouteDefinition[] = [
  {
    id: "J1",
    code: "J1",
    name: "J1 — Direct Magnetic Separation",
    shortName: "Direct Mag Sep",
    summary: "Direct physical magnetic separation without prior reduction or chemical conversion.",
    activeUnitIds: [
      "feed_hopper",
      "prep_grinding",
      "mag_sep_dry",
      "fe_concentrate",
      "tailings_bay",
    ],
    sourceRefs: ["ref-13 (Khanna 2022)", "ref-06 (Hassanzadeh 2023a)"],
    evidenceStatus: "literature_referenced",
    evidenceNote: "Literature criterion: magnetite presence detected via XRD. Quantitative recovery is not modeled in 3D.",
  },
  {
    id: "J2",
    code: "J2",
    name: "J2 — Low-temperature H₂ Reduction + Wet Magnetic Separation",
    shortName: "Low-T H₂ + Wet Mag",
    summary: "Low-temperature hydrogen reduction branch feeding wet magnetic separation and dewatering.",
    activeUnitIds: [
      "feed_hopper",
      "prep_grinding",
      "h2_reactor_lt",
      "wet_mag_sep",
      "dewatering",
      "fe_concentrate",
      "tailings_bay",
    ],
    sourceRefs: ["ref-05 (Samouhos 2017)", "ref-06 (Hassanzadeh 2023a)", "ref-07 (Pilla 2023)"],
    evidenceStatus: "literature_referenced",
    evidenceNote: "Literature notes NaOH waste burden risk. Operating parameters are not simulated here.",
  },
  {
    id: "J3",
    code: "J3",
    name: "J3 — High-temperature H₂ Reduction",
    shortName: "High-T H₂ Reduction",
    summary: "High-temperature hydrogen reduction branch followed by magnetic separation and dewatering.",
    activeUnitIds: [
      "feed_hopper",
      "prep_grinding",
      "h2_reactor_ht",
      "wet_mag_sep",
      "dewatering",
      "fe_concentrate",
      "tailings_bay",
    ],
    sourceRefs: ["ref-08 (Agrawal 2023)", "ref-14 (Hassanzadeh 2023b)"],
    evidenceStatus: "needs_verification",
    evidenceNote: "Capped at conditional_test in Rust engine; metallization does not guarantee magnetic separability.",
  },
  {
    id: "J4",
    code: "J4",
    name: "J4 — Carbothermal Reduction + Sodium Salt",
    shortName: "Carbothermal + Na Salt",
    summary: "Carbothermal reduction rotary kiln branch with sodium salt addition prior to wet magnetic separation.",
    activeUnitIds: [
      "feed_hopper",
      "prep_grinding",
      "carbo_kiln",
      "wet_mag_sep",
      "dewatering",
      "fe_concentrate",
      "tailings_bay",
    ],
    sourceRefs: ["ref-12 (Cardenia 2019)", "ref-09 (Rao 2013)", "ref-10 (Zhu 2012)"],
    evidenceStatus: "literature_referenced",
    evidenceNote: "P90 size reference derives from reduction roasting studies; cross-route calibration remains open.",
  },
  {
    id: "J5",
    code: "J5",
    name: "J5 — Hydrochemical Conversion of Goethite to Magnetite",
    shortName: "Hydrochemical Goethite",
    summary: "Hydrochemical conversion branch targeting goethite-bearing residue prior to magnetic separation.",
    activeUnitIds: [
      "feed_hopper",
      "prep_grinding",
      "hydro_autoclave",
      "wet_mag_sep",
      "dewatering",
      "fe_concentrate",
      "tailings_bay",
    ],
    sourceRefs: ["ref-11 (Shoppert 2022b)"],
    evidenceStatus: "uncalibrated",
    evidenceNote: "Quantitative minimum goethite fraction threshold is uncalibrated in project literature.",
  },
];

export const PLANT_UNITS: PlantUnitSpec[] = [
  {
    id: "feed_hopper",
    tag: "U-101",
    name: "Residue Feed Hopper",
    zone: "Head-End",
    conceptualFunction: "Common receiving point for post-scandium-recovery bauxite residue entering any route J1–J5.",
    geometry: "hopper",
    position: [-9.2, 1.35, 0],
    size: [1.8, 2.7, 1.8],
    inputs: ["Post-Sc-recovery residue (XRF/XRD characterized)"],
    outputs: ["Conditioned raw feed stream"],
    routes: ["J1", "J2", "J3", "J4", "J5"],
    dataStatus: "not_available",
    evidenceNote: "Equipment geometry and capacity are illustrative only; plant throughput is not specified.",
    sourceRef: "Illustrative layout slot",
    evidenceKind: "illustrative",
  },
  {
    id: "prep_grinding",
    tag: "U-102",
    name: "Conditioning & Grinding Mill",
    zone: "Head-End",
    conceptualFunction: "Conceptual size reduction and feed preparation stage shared across all five pathways.",
    geometry: "mill",
    position: [-6.0, 1.1, 0],
    size: [2.2, 1.8, 1.6],
    inputs: ["Raw residue feed"],
    outputs: ["Prepared feed routed to selected branch"],
    routes: ["J1", "J2", "J3", "J4", "J5"],
    dataStatus: "needs_verification",
    evidenceNote: "P90 size threshold reference in literature originates from carbothermal reduction; cross-route applicability needs verification.",
    sourceRef: "ref-09 (Rao 2013), ref-10 (Zhu 2012)",
    evidenceKind: "literature",
  },
  {
    id: "mag_sep_dry",
    tag: "U-201",
    name: "Direct Magnetic Separator",
    zone: "J1 Branch",
    conceptualFunction: "Conceptual physical magnetic separation unit used exclusively when magnetite is present (J1).",
    geometry: "separator",
    position: [-1.0, 1.25, -4.4],
    size: [2.2, 2.2, 1.6],
    inputs: ["Prepared residue feed"],
    outputs: ["Direct magnetic concentrate", "Non-magnetic residue"],
    routes: ["J1"],
    dataStatus: "literature_referenced",
    evidenceNote: "Direct separation requires detectable magnetite phase; operating field strength is not fixed here.",
    sourceRef: "ref-13 (Khanna 2022), ref-06 (Hassanzadeh 2023a)",
    evidenceKind: "literature",
  },
  {
    id: "h2_reactor_lt",
    tag: "U-301",
    name: "Low-T H₂ Reduction Reactor",
    zone: "J2 Branch",
    conceptualFunction: "Conceptual low-temperature hydrogen reduction unit converting oxide/oxyhydroxide feed for J2.",
    geometry: "reactor",
    position: [-1.0, 1.55, -2.0],
    size: [1.5, 3.1, 1.5],
    inputs: ["Prepared residue feed", "Hydrogen gas (condition not simulated)", "Alkali additive (if required)"],
    outputs: ["Reduced solid intermediate"],
    routes: ["J2"],
    dataStatus: "literature_referenced",
    evidenceNote: "Literature reports NaOH burden risk above reference level; no live flowrate or temperature computed in 3D.",
    sourceRef: "ref-05 (Samouhos 2017), ref-07 (Pilla 2023)",
    evidenceKind: "literature",
  },
  {
    id: "h2_reactor_ht",
    tag: "U-302",
    name: "High-T H₂ Reduction Furnace",
    zone: "J3 Branch",
    conceptualFunction: "Conceptual high-temperature hydrogen reduction unit for J3 pathway.",
    geometry: "reactor",
    position: [-1.0, 1.75, 0.3],
    size: [1.7, 3.5, 1.7],
    inputs: ["Prepared residue feed", "Hydrogen gas (condition not simulated)"],
    outputs: ["High-temperature reduced solid"],
    routes: ["J3"],
    dataStatus: "needs_verification",
    evidenceNote: "Rust backend caps J3 at conditional_test because high metallization does not guarantee magnetic separability.",
    sourceRef: "ref-08 (Agrawal 2023), ref-14 (Hassanzadeh 2023b)",
    evidenceKind: "literature",
  },
  {
    id: "carbo_kiln",
    tag: "U-303",
    name: "Carbothermal Kiln (+ Na Salt)",
    zone: "J4 Branch",
    conceptualFunction: "Conceptual rotary kiln for carbothermal reduction with sodium salt conditioning (J4).",
    geometry: "kiln",
    position: [-1.0, 1.15, 2.7],
    size: [3.2, 1.4, 1.4],
    inputs: ["Prepared residue feed", "Reductant & sodium salt (dosage not simulated)"],
    outputs: ["Roasted product routed to wet magnetic separation"],
    routes: ["J4"],
    dataStatus: "literature_referenced",
    evidenceNote: "Process conditions cited in literature only; rotary kiln dimensions and RPM are illustrative.",
    sourceRef: "ref-12 (Cardenia 2019), ref-09 (Rao 2013), ref-10 (Zhu 2012)",
    evidenceKind: "literature",
  },
  {
    id: "hydro_autoclave",
    tag: "U-304",
    name: "Hydrochemical Reactor",
    zone: "J5 Branch",
    conceptualFunction: "Conceptual hydrochemical conversion reactor for transforming goethite toward magnetite (J5).",
    geometry: "autoclave",
    position: [-1.0, 1.35, 5.0],
    size: [1.8, 2.5, 1.8],
    inputs: ["Goethite-bearing residue feed", "Alkaline reagent (not simulated)"],
    outputs: ["Converted magnetite-bearing slurry"],
    routes: ["J5"],
    dataStatus: "uncalibrated",
    evidenceNote: "Minimum numeric goethite fraction threshold is uncalibrated in project literature.",
    sourceRef: "ref-11 (Shoppert 2022b)",
    evidenceKind: "literature",
  },
  {
    id: "wet_mag_sep",
    tag: "U-401",
    name: "Wet Magnetic Separator",
    zone: "Separation",
    conceptualFunction: "Shared wet magnetic separation stage receiving reduced/converted streams from J2–J5.",
    geometry: "separator",
    position: [3.7, 1.25, 1.5],
    size: [2.1, 2.2, 1.8],
    inputs: ["Reduced or converted intermediate stream (J2–J5)"],
    outputs: ["Magnetic concentrate slurry", "Non-magnetic tailings slurry"],
    routes: ["J2", "J3", "J4", "J5"],
    dataStatus: "not_available",
    evidenceNote: "Operating magnetic field intensity and slurry density are not calibrated for this layout.",
    sourceRef: "Illustrative shared unit",
    evidenceKind: "illustrative",
  },
  {
    id: "dewatering",
    tag: "U-402",
    name: "Thickener / Dewatering",
    zone: "Separation",
    conceptualFunction: "Conceptual solid/liquid separation stage shared by J2–J5 before product storage and tailings dispatch.",
    geometry: "thickener",
    position: [6.4, 0.9, 1.5],
    size: [2.3, 1.6, 2.3],
    inputs: ["Magnetic concentrate slurry", "Tailings slurry (conceptual)"],
    outputs: ["Dewatered Fe-rich concentrate", "Dewatered residue"],
    routes: ["J2", "J3", "J4", "J5"],
    dataStatus: "not_available",
    evidenceNote: "Flocculant dosage, underflow solids, and water recycle balance are not available.",
    sourceRef: "Illustrative shared unit",
    evidenceKind: "illustrative",
  },
  {
    id: "fe_concentrate",
    tag: "U-501",
    name: "Fe-Rich Concentrate Bay",
    zone: "Back-End",
    conceptualFunction: "Terminal product storage placeholder for magnetic concentrate from any evaluated pathway.",
    geometry: "storage",
    position: [9.4, 1.1, -1.6],
    size: [2.0, 2.0, 2.0],
    inputs: ["Dewatered / dry magnetic concentrate"],
    outputs: ["Product assay slot (not predicted in 3D)"],
    routes: ["J1", "J2", "J3", "J4", "J5"],
    dataStatus: "not_available",
    evidenceNote: "Does not display predicted Fe grade or recovery percentage.",
    sourceRef: "Illustrative terminal node",
    evidenceKind: "illustrative",
  },
  {
    id: "tailings_bay",
    tag: "U-502",
    name: "Tailings & Residue Handling",
    zone: "Back-End",
    conceptualFunction: "Terminal waste handling bay for non-magnetic solids and spent process residue.",
    geometry: "storage",
    position: [9.4, 0.95, 3.8],
    size: [2.2, 1.7, 2.0],
    inputs: ["Non-magnetic residue / tailings"],
    outputs: ["Environmental management slot (unverified)"],
    routes: ["J1", "J2", "J3", "J4", "J5"],
    dataStatus: "not_available",
    evidenceNote: "Waste mass balance and Na leaching risk quantification require laboratory testing.",
    sourceRef: "Illustrative terminal node",
    evidenceKind: "illustrative",
  },
];

export const PROCESS_STREAMS: ProcessStreamSpec[] = [
  // Common feed
  {
    id: "s-feed-prep",
    label: "Raw Residue Feed",
    kind: "feed",
    routes: ["J1", "J2", "J3", "J4", "J5"],
    fromUnitId: "feed_hopper",
    toUnitId: "prep_grinding",
    waypoints: [
      [-8.3, 0.9, 0],
      [-7.1, 0.9, 0],
    ],
  },
  // Branch feeds from U-102
  {
    id: "s-prep-j1",
    label: "Prepared Feed → J1",
    kind: "feed",
    routes: ["J1"],
    fromUnitId: "prep_grinding",
    toUnitId: "mag_sep_dry",
    waypoints: [
      [-4.9, 0.9, 0],
      [-3.8, 0.9, -4.4],
      [-2.1, 0.9, -4.4],
    ],
  },
  {
    id: "s-prep-j2",
    label: "Prepared Feed → J2",
    kind: "feed",
    routes: ["J2"],
    fromUnitId: "prep_grinding",
    toUnitId: "h2_reactor_lt",
    waypoints: [
      [-4.9, 0.9, 0],
      [-3.4, 0.9, -2.0],
      [-1.8, 0.9, -2.0],
    ],
  },
  {
    id: "s-prep-j3",
    label: "Prepared Feed → J3",
    kind: "feed",
    routes: ["J3"],
    fromUnitId: "prep_grinding",
    toUnitId: "h2_reactor_ht",
    waypoints: [
      [-4.9, 0.9, 0],
      [-3.2, 0.9, 0.3],
      [-1.9, 0.9, 0.3],
    ],
  },
  {
    id: "s-prep-j4",
    label: "Prepared Feed → J4",
    kind: "feed",
    routes: ["J4"],
    fromUnitId: "prep_grinding",
    toUnitId: "carbo_kiln",
    waypoints: [
      [-4.9, 0.9, 0],
      [-3.4, 0.9, 2.7],
      [-2.6, 0.9, 2.7],
    ],
  },
  {
    id: "s-prep-j5",
    label: "Prepared Feed → J5",
    kind: "feed",
    routes: ["J5"],
    fromUnitId: "prep_grinding",
    toUnitId: "hydro_autoclave",
    waypoints: [
      [-4.9, 0.9, 0],
      [-3.5, 0.9, 5.0],
      [-1.9, 0.9, 5.0],
    ],
  },
  // Intermediate streams into wet magnetic separation (J2–J5)
  {
    id: "s-j2-wet",
    label: "Reduced Solid → Wet Mag",
    kind: "intermediate",
    routes: ["J2"],
    fromUnitId: "h2_reactor_lt",
    toUnitId: "wet_mag_sep",
    waypoints: [
      [-0.2, 1.0, -2.0],
      [1.8, 1.0, -2.0],
      [2.6, 1.0, 1.5],
    ],
  },
  {
    id: "s-j3-wet",
    label: "High-T Reduced → Wet Mag",
    kind: "intermediate",
    routes: ["J3"],
    fromUnitId: "h2_reactor_ht",
    toUnitId: "wet_mag_sep",
    waypoints: [
      [-0.1, 1.0, 0.3],
      [1.8, 1.0, 0.3],
      [2.6, 1.0, 1.5],
    ],
  },
  {
    id: "s-j4-wet",
    label: "Roasted Product → Wet Mag",
    kind: "intermediate",
    routes: ["J4"],
    fromUnitId: "carbo_kiln",
    toUnitId: "wet_mag_sep",
    waypoints: [
      [0.6, 1.0, 2.7],
      [1.9, 1.0, 2.7],
      [2.6, 1.0, 1.5],
    ],
  },
  {
    id: "s-j5-wet",
    label: "Converted Slurry → Wet Mag",
    kind: "intermediate",
    routes: ["J5"],
    fromUnitId: "hydro_autoclave",
    toUnitId: "wet_mag_sep",
    waypoints: [
      [-0.1, 1.0, 5.0],
      [1.9, 1.0, 5.0],
      [2.6, 1.0, 1.5],
    ],
  },
  // Wet Mag → Dewatering
  {
    id: "s-wet-dewater",
    label: "Separated Slurry → Dewatering",
    kind: "intermediate",
    routes: ["J2", "J3", "J4", "J5"],
    fromUnitId: "wet_mag_sep",
    toUnitId: "dewatering",
    waypoints: [
      [4.7, 0.9, 1.5],
      [5.3, 0.9, 1.5],
    ],
  },
  // Product streams
  {
    id: "s-j1-product",
    label: "Direct Magnetic Concentrate",
    kind: "product",
    routes: ["J1"],
    fromUnitId: "mag_sep_dry",
    toUnitId: "fe_concentrate",
    waypoints: [
      [0.1, 1.0, -4.4],
      [7.2, 1.0, -4.4],
      [8.4, 1.0, -1.6],
    ],
  },
  {
    id: "s-dewater-product",
    label: "Fe-Rich Concentrate",
    kind: "product",
    routes: ["J2", "J3", "J4", "J5"],
    fromUnitId: "dewatering",
    toUnitId: "fe_concentrate",
    waypoints: [
      [7.5, 0.9, 1.5],
      [8.1, 0.9, -1.6],
      [8.4, 0.9, -1.6],
    ],
  },
  // Waste / tailings streams
  {
    id: "s-j1-waste",
    label: "Non-Magnetic Residue (J1)",
    kind: "waste",
    routes: ["J1"],
    fromUnitId: "mag_sep_dry",
    toUnitId: "tailings_bay",
    waypoints: [
      [0.1, 0.65, -4.4],
      [1.2, 0.65, -3.5],
      [5.8, 0.65, 4.4],
      [8.3, 0.65, 3.8],
    ],
  },
  {
    id: "s-dewater-waste",
    label: "Tailings / Spent Residue",
    kind: "waste",
    routes: ["J2", "J3", "J4", "J5"],
    fromUnitId: "dewatering",
    toUnitId: "tailings_bay",
    waypoints: [
      [7.5, 0.65, 1.5],
      [8.0, 0.65, 3.8],
      [8.3, 0.65, 3.8],
    ],
  },
];
