import { useState } from "react";
import { Box, EyeOff, FolderOpen, Grid3X3, Maximize2 } from "lucide-react";
import {
  ILLUSTRATIVE_PLANT_UNITS,
  ILLUSTRATIVE_SOURCES,
} from "../data/illustrative";
import { HonestyBanner } from "../components/domain/HonestyBanner";
import { SourceCitationCard } from "../components/domain/SourceCitation";
import { Button } from "../components/ui/Button";
import { StatusBadge } from "../components/ui/StatusBadge";
import { Tooltip } from "../components/ui/Tooltip";

export default function Plant3DPage() {
  const [selectedId, setSelectedId] = useState<string>(
    ILLUSTRATIVE_PLANT_UNITS[1].id,
  );
  const selectedUnit =
    ILLUSTRATIVE_PLANT_UNITS.find((u) => u.id === selectedId) ??
    ILLUSTRATIVE_PLANT_UNITS[0];
  const citation = ILLUSTRATIVE_SOURCES.find(
    (s) => s.id === selectedUnit.citationId,
  );

  return (
    <div className="page-stack page-enter">
      <HonestyBanner message="Spatial viewport is a schematic layout placeholder. No WebGL CAD mesh, physics simulation, or live PLC telemetry is loaded — 3D engine connects in Phase 4." />

      <div className="grid-split-right">
        <section
          className="card"
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Plant Spatial Layout Viewport</h2>
              <p className="card-subtitle">
                Select a process unit node below to inspect backend bindings
              </p>
            </div>
            <StatusBadge variant="warning" dot>
              3D Engine: Coming in next phase
            </StatusBadge>
          </div>

          {/* Architectural Schematic Placeholder Canvas */}
          <div
            style={{
              position: "relative",
              minHeight: 370,
              borderRadius: 16,
              border: "1px dashed var(--border-strong)",
              backgroundColor: "var(--sidebar-bg)",
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 18,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <StatusBadge variant="illustrative">
                Schematic Placeholder (Not Live 3D)
              </StatusBadge>
              <div style={{ display: "flex", gap: 6 }}>
                <Tooltip content="Coming in next phase — requires glTF/CAD loader">
                  <Button variant="secondary" size="sm" disabled>
                    <FolderOpen size={13} />
                    Load glTF
                  </Button>
                </Tooltip>
                <Tooltip content="Coming in next phase">
                  <Button variant="secondary" size="icon" disabled aria-label="Wireframe mode">
                    <Grid3X3 size={14} />
                  </Button>
                </Tooltip>
                <Tooltip content="Coming in next phase">
                  <Button variant="secondary" size="icon" disabled aria-label="Toggle layers">
                    <EyeOff size={14} />
                  </Button>
                </Tooltip>
                <Tooltip content="Coming in next phase">
                  <Button variant="secondary" size="icon" disabled aria-label="Fit view">
                    <Maximize2 size={14} />
                  </Button>
                </Tooltip>
              </div>
            </div>

            {/* Interactive Unit Node Flow */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))",
                gap: 10,
                alignItems: "center",
                margin: "24px 0",
              }}
            >
              {ILLUSTRATIVE_PLANT_UNITS.map((unit) => {
                const active = unit.id === selectedId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setSelectedId(unit.id)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      gap: 6,
                      padding: "12px 12px",
                      borderRadius: 12,
                      border: `1px solid ${
                        active
                          ? "var(--accent-magenta)"
                          : "rgba(255,255,255,0.12)"
                      }`,
                      backgroundColor: active
                        ? "rgba(217, 74, 155, 0.16)"
                        : "rgba(41, 38, 44, 0.88)",
                      color: "#f3f0f3",
                      textAlign: "left",
                      transition:
                        "border-color 150ms ease, background-color 150ms ease",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        width: "100%",
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: active ? "#f9a8d4" : "var(--accent-orange)",
                        }}
                      >
                        {unit.tag}
                      </span>
                      <Box size={13} style={{ opacity: 0.7 }} aria-hidden="true" />
                    </div>
                    <span style={{ fontSize: 11.5, fontWeight: 500, lineHeight: 1.25 }}>
                      {unit.name}
                    </span>
                    <span style={{ fontSize: 10, color: "#a7a0aa" }}>
                      {unit.stage}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="mono"
              style={{
                fontSize: 10.5,
                color: "#968fa0",
                display: "flex",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span>CRS: awaiting load_plant_mesh_manifest</span>
              <span>Selected: {selectedUnit.tag} · Mesh: {selectedUnit.meshStatus}</span>
            </div>
          </div>
        </section>

        <aside className="card page-stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <span className="mono" style={{ fontSize: 11, color: "var(--accent-orange)" }}>
                {selectedUnit.tag}
              </span>
              <h3 className="card-title">{selectedUnit.name}</h3>
            </div>
            <StatusBadge variant="neutral">{selectedUnit.meshStatus}</StatusBadge>
          </div>

          <p style={{ margin: 0, fontSize: 12.2, color: "var(--text-secondary)" }}>
            {selectedUnit.description}
          </p>

          <div className="kv-grid">
            <div className="kv-item">
              <div className="kv-label">Plant Zone</div>
              <div className="kv-value">{selectedUnit.zone}</div>
            </div>
            <div className="kv-item">
              <div className="kv-label">Process Stage</div>
              <div className="kv-value">{selectedUnit.stage}</div>
            </div>
            <div className="kv-item" style={{ gridColumn: "1 / -1" }}>
              <div className="kv-label">Planned Telemetry Namespace</div>
              <div className="kv-value mono">{selectedUnit.telemetryBinding}</div>
            </div>
          </div>

          {citation && (
            <div>
              <div className="section-label" style={{ marginBottom: 8 }}>
                Linked Layout Reference
              </div>
              <SourceCitationCard source={citation} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
