import type { NavItemConfig } from "../types/domain";

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: "overview",
    label: "Overview",
    shortLabel: "Overview",
    description: "Workspace summary, layout slots, and backend readiness.",
    group: "core",
    accent: "magenta",
  },
  {
    id: "materials",
    label: "Material Analysis",
    shortLabel: "Materials",
    description: "Residue feed registry, draft input form, and assay slot view.",
    group: "core",
  },
  {
    id: "decision",
    label: "Decision Support",
    shortLabel: "Decision",
    description: "Multi-criteria pathway slots governed strictly by Rust backend.",
    group: "analysis",
    accent: "orange",
  },
  {
    id: "plant3d",
    label: "3D Plant",
    shortLabel: "3D Plant",
    description: "Spatial plant unit layout placeholder and tag inspector.",
    group: "analysis",
  },
  {
    id: "scenarios",
    label: "Scenario Lab",
    shortLabel: "Scenarios",
    description: "Process envelope comparison workspace and state previews.",
    group: "analysis",
  },
  {
    id: "literature",
    label: "Literature Center",
    shortLabel: "Literature",
    description: "Provenance repository, standards, and citation bindings.",
    group: "analysis",
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    description: "Theme, motion, sidebar behavior, and runtime diagnostics.",
    group: "system",
  },
];

export const PAGE_META_MAP = Object.fromEntries(
  NAV_ITEMS.map((item) => [item.id, item]),
) as Record<NavItemConfig["id"], NavItemConfig>;
