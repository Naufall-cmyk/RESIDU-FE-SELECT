import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Box,
  Cpu,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  PLANT_UNITS,
  ROUTE_DEFINITIONS,
  STREAM_LEGEND,
  type DataAvailabilityStatus,
  type RouteKey,
} from "../data/plantLayout";
import { useSettings } from "../context/SettingsContext";
import {
  syncRoutesWithRustBackend,
  type RouteSyncResult,
} from "../services/routeSync";
import {
  PlantSceneCanvas,
  type QualityMode,
  type SceneMetrics,
} from "../components/plant3d/PlantSceneCanvas";
import { detectWebGLSupport } from "../components/plant3d/webgl";
import { SceneErrorBoundary } from "../components/plant3d/SceneErrorBoundary";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";
import { StatusBadge, type BadgeVariant } from "../components/ui/StatusBadge";

function statusBadgeVariant(status: DataAvailabilityStatus): BadgeVariant {
  switch (status) {
    case "literature_referenced":
      return "info";
    case "needs_verification":
      return "warning";
    case "uncalibrated":
      return "danger";
    case "not_available":
    default:
      return "neutral";
  }
}

export default function Plant3DPage() {
  const { effectiveReducedMotion } = useSettings();
  const [selectedRoute, setSelectedRoute] = useState<RouteKey>("J2");
  const [selectedUnitId, setSelectedUnitId] = useState<string>("h2_reactor_lt");
  const [quality, setQuality] = useState<QualityMode>("balanced");
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const effectiveAnimateFlow = !effectiveReducedMotion && animateFlow;
  const [forceSchematicFallback, setForceSchematicFallback] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [metrics, setMetrics] = useState<SceneMetrics | null>(null);
  const [syncState, setSyncState] = useState<RouteSyncResult | null>(null);
  const [syncing, setSyncing] = useState(false);

  const webglAvailable = useMemo(() => detectWebGLSupport(), []);
  const show3D = webglAvailable && !forceSchematicFallback;

  const activeRouteDef = useMemo(
    () =>
      ROUTE_DEFINITIONS.find((r) => r.id === selectedRoute) ??
      ROUTE_DEFINITIONS[0],
    [selectedRoute],
  );

  const selectedUnit = useMemo(
    () => PLANT_UNITS.find((u) => u.id === selectedUnitId) ?? null,
    [selectedUnitId],
  );

  const handleMetrics = useCallback((m: SceneMetrics) => {
    setMetrics(m);
  }, []);

  const handleRouteChange = useCallback((route: RouteKey) => {
    setSelectedRoute(route);
    // Focus primary branch unit for the selected pathway
    const branchUnitMap: Record<RouteKey, string> = {
      J1: "mag_sep_dry",
      J2: "h2_reactor_lt",
      J3: "h2_reactor_ht",
      J4: "carbo_kiln",
      J5: "hydro_autoclave",
    };
    setSelectedUnitId(branchUnitMap[route]);
  }, []);

  const handleSyncRust = useCallback(async () => {
    setSyncing(true);
    const result = await syncRoutesWithRustBackend();
    setSyncState(result);
    setSyncing(false);
  }, []);

  useEffect(() => {
    let active = true;
    void syncRoutesWithRustBackend().then((result) => {
      if (active) setSyncState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const syncedRoute = syncState?.byRoute[selectedRoute];

  return (
    <div className="page-stack page-enter">
      {/* Mandatory scientific disclaimer */}
      <div className="plant-disclaimer" role="note">
        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
          <AlertTriangle
            size={15}
            style={{ color: "var(--warning)", flexShrink: 0 }}
            aria-hidden="true"
          />
          <span>
            <strong>Conceptual 3D Process Layout — Not a validated process simulation.</strong>{" "}
            Stream animation illustrates routing only and does not represent kinetics, mass balance,
            thermodynamics, or predicted Fe recovery.
          </span>
        </div>
        <StatusBadge variant="illustrative">Illustrative Geometry</StatusBadge>
      </div>

      {/* Shared J1–J5 Route Selector */}
      <section className="card" aria-label="Recovery route selector">
        <div className="card-header" style={{ marginBottom: 10 }}>
          <div>
            <h2 className="card-title">Shared Plant Route Selection (J1–J5)</h2>
            <p className="card-subtitle">
              One unified conceptual plant layout highlights active branch units and material streams
              for the selected pathway.
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StatusBadge
              variant={syncState?.connected ? "success" : "warning"}
              dot
            >
              {syncState?.connected ? "Rust Engine Synced" : "Backend Offline"}
            </StatusBadge>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSyncRust}
              disabled={syncing}
            >
              <RefreshCw size={13} />
              {syncing ? "Syncing…" : "Sync Rust"}
            </Button>
          </div>
        </div>

        <div className="plant-route-grid" role="group" aria-label="Select recovery pathway">
          {ROUTE_DEFINITIONS.map((route) => {
            const active = route.id === selectedRoute;
            const rustStatus = syncState?.byRoute[route.id]?.status;
            return (
              <button
                key={route.id}
                type="button"
                className={`plant-route-btn ${active ? "active" : ""}`}
                aria-pressed={active}
                onClick={() => handleRouteChange(route.id)}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    width: "100%",
                    gap: 6,
                  }}
                >
                  <span
                    className="mono"
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: active ? "var(--accent-magenta)" : "var(--accent-orange)",
                    }}
                  >
                    {route.code}
                  </span>
                  <StatusBadge variant={statusBadgeVariant(route.evidenceStatus)}>
                    {rustStatus ?? route.evidenceStatus.replace(/_/g, " ")}
                  </StatusBadge>
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>
                  {route.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 3D Viewport + Inspector */}
      <div className="plant-layout-grid">
        <section className="card plant-viewport-card">
          <div className="plant-toolbar">
            <div>
              <h3 className="card-title">{activeRouteDef.name}</h3>
              <p className="card-subtitle">{activeRouteDef.summary}</p>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              <div className="pill-group" role="group" aria-label="Visual quality mode">
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: "4px 10px", fontSize: 11 }}
                  aria-pressed={quality === "balanced"}
                  onClick={() => setQuality("balanced")}
                >
                  Balanced
                </button>
                <button
                  type="button"
                  className="pill-btn"
                  style={{ padding: "4px 10px", fontSize: 11 }}
                  aria-pressed={quality === "low"}
                  onClick={() => setQuality("low")}
                >
                  Low Quality
                </button>
              </div>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAnimateFlow((v) => !v)}
                aria-pressed={effectiveAnimateFlow}
                disabled={effectiveReducedMotion}
              >
                {effectiveAnimateFlow ? <Pause size={13} /> : <Play size={13} />}
                {effectiveAnimateFlow ? "Pause Flow" : "Play Flow"}
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setResetSignal((n) => n + 1)}
                disabled={!show3D}
              >
                <RotateCcw size={13} />
                Reset Camera
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => setForceSchematicFallback((v) => !v)}
              >
                <SlidersHorizontal size={13} />
                {forceSchematicFallback ? "Enable 3D" : "2D Fallback"}
              </Button>
            </div>
          </div>

          <div className="plant-canvas-shell">
            {show3D ? (
              <SceneErrorBoundary
                onFallback={() => setForceSchematicFallback(true)}
              >
                <div className="plant-canvas-overlay-top">
                  <span className="plant-hud-pill">
                    <Box size={12} />
                    Route: {selectedRoute} · {quality === "low" ? "Low Quality" : "Balanced"}
                  </span>
                  <span className="plant-hud-pill">
                    Drag: Orbit · Scroll: Zoom · Right-drag: Pan
                  </span>
                </div>

                <PlantSceneCanvas
                  selectedRoute={selectedRoute}
                  selectedUnitId={selectedUnitId}
                  onSelectUnit={setSelectedUnitId}
                  quality={quality}
                  animateFlow={effectiveAnimateFlow}
                  resetSignal={resetSignal}
                  onMetrics={handleMetrics}
                />

                <div className="plant-canvas-overlay-bottom">
                  <span className="plant-hud-pill">
                    <Cpu size={12} />
                    {metrics
                      ? `${metrics.meshes} meshes · ${metrics.triangles} tris · ${metrics.activeStreams} active streams`
                      : "Measuring scene…"}
                  </span>
                  <span className="plant-hud-pill">
                    Conceptual layout only
                  </span>
                </div>
              </SceneErrorBoundary>
            ) : (
              <div
                style={{
                  height: "100%",
                  padding: 18,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 10,
                  textAlign: "center",
                }}
              >
                <StatusBadge variant="warning">
                  {webglAvailable ? "2D Fallback Mode Enabled" : "WebGL Unavailable"}
                </StatusBadge>
                <h3 style={{ margin: 0, fontSize: 14, color: "#f3f0f3" }}>
                  Interactive Unit Selection Remains Fully Usable
                </h3>
                <p style={{ margin: 0, maxWidth: 420, fontSize: 12, color: "#a7a0aa" }}>
                  {webglAvailable
                    ? "The 3D viewport is paused to save GPU/RAM. Select any unit chip below to inspect inputs, outputs, and literature status."
                    : "WebGL context is not supported on this device or browser. Use the process unit selector below to inspect the layout."}
                </p>
              </div>
            )}
          </div>

          {/* Stream Legend */}
          <div className="plant-legend" aria-label="Material stream legend">
            {(Object.entries(STREAM_LEGEND) as [keyof typeof STREAM_LEGEND, typeof STREAM_LEGEND.feed][]).map(
              ([key, info]) => (
                <div key={key} className="plant-legend-item" title={info.description}>
                  <span
                    className="plant-legend-swatch"
                    style={{ backgroundColor: info.color }}
                    aria-hidden="true"
                  />
                  <span>{info.label}</span>
                </div>
              ),
            )}
          </div>

          {/* Unit List Selector (works identically with or without 3D!) */}
          <div>
            <div className="section-label" style={{ marginBottom: 8 }}>
              Process Units ({activeRouteDef.activeUnitIds.length} active in {selectedRoute} / {PLANT_UNITS.length} shared)
            </div>
            <div className="plant-unit-list">
              {PLANT_UNITS.map((unit) => {
                const isActiveInRoute = unit.routes.includes(selectedRoute);
                const isSelected = unit.id === selectedUnitId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    className={`plant-unit-chip ${isSelected ? "selected" : ""} ${
                      isActiveInRoute ? "" : "dimmed"
                    }`.trim()}
                    onClick={() => setSelectedUnitId(unit.id)}
                  >
                    <span
                      className="mono"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: isSelected
                          ? "var(--accent-magenta)"
                          : "var(--accent-orange)",
                      }}
                    >
                      {unit.tag}
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 500, color: "var(--text-primary)" }}>
                      {unit.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Unit Inspector & Evidence Panel */}
        <aside className="page-stack">
          <section className="card page-stack">
            {selectedUnit ? (
              <>
                <div className="card-header" style={{ marginBottom: 0 }}>
                  <div>
                    <span className="mono" style={{ fontSize: 11, color: "var(--accent-orange)", fontWeight: 700 }}>
                      {selectedUnit.tag} · {selectedUnit.zone}
                    </span>
                    <h3 className="card-title">{selectedUnit.name}</h3>
                  </div>
                  <StatusBadge variant={statusBadgeVariant(selectedUnit.dataStatus)}>
                    {selectedUnit.dataStatus.replace(/_/g, " ")}
                  </StatusBadge>
                </div>

                <p style={{ margin: 0, fontSize: 12.2, color: "var(--text-secondary)" }}>
                  {selectedUnit.conceptualFunction}
                </p>

                <div className="kv-grid">
                  <div className="kv-item">
                    <div className="kv-label">Conceptual Inputs</div>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 16, fontSize: 11.5, color: "var(--text-primary)" }}>
                      {selectedUnit.inputs.map((inp) => (
                        <li key={inp}>{inp}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="kv-item">
                    <div className="kv-label">Conceptual Outputs</div>
                    <ul style={{ margin: "4px 0 0", paddingLeft: 16, fontSize: 11.5, color: "var(--text-primary)" }}>
                      {selectedUnit.outputs.map((out) => (
                        <li key={out}>{out}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="kv-item">
                  <div className="kv-label">Operating Parameters (Temp / Flow / Pressure / Dose)</div>
                  <div style={{ marginTop: 4, fontSize: 11.5, color: "var(--text-muted)" }}>
                    Not available / unverified in 3D view — conceptual layout does not simulate operating setpoints.
                  </div>
                </div>

                <div className="citation-card">
                  <div className="citation-top">
                    <span className="section-label">Evidence & Source</span>
                    <StatusBadge
                      variant={
                        selectedUnit.evidenceKind === "literature"
                          ? "info"
                          : "illustrative"
                      }
                    >
                      {selectedUnit.evidenceKind}
                    </StatusBadge>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: "var(--accent-orange)" }}>
                    {selectedUnit.sourceRef}
                  </div>
                  <p style={{ margin: 0, fontSize: 11.5, color: "var(--text-secondary)" }}>
                    {selectedUnit.evidenceNote}
                  </p>
                </div>
              </>
            ) : (
              <EmptyState
                title="No unit selected"
                description="Click any process unit in the 3D scene or unit list to inspect details."
              />
            )}
          </section>

          <section className="card page-stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <h3 className="card-title">Route Evidence ({selectedRoute})</h3>
                <p className="card-subtitle">
                  Separates literature references from illustrative spatial layout
                </p>
              </div>
              <StatusBadge variant={statusBadgeVariant(activeRouteDef.evidenceStatus)}>
                {activeRouteDef.evidenceStatus.replace(/_/g, " ")}
              </StatusBadge>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)" }}>
              {activeRouteDef.evidenceNote}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {activeRouteDef.sourceRefs.map((ref) => (
                <span key={ref} className="citation-chip mono">
                  {ref}
                </span>
              ))}
            </div>

            <div className="kv-item">
              <div className="kv-label">Rust Backend Route Sync</div>
              <div style={{ marginTop: 4, fontSize: 11.5, color: "var(--text-primary)" }}>
                {syncState?.message ?? "Checking Tauri IPC availability…"}
              </div>
              {syncedRoute && (
                <div style={{ marginTop: 6, fontSize: 11, color: "var(--text-secondary)" }}>
                  Status: <strong className="mono">{syncedRoute.status}</strong> · Confidence:{" "}
                  <strong className="mono">{syncedRoute.confidence}</strong>
                </div>
              )}
              {syncState?.blockedReason && (
                <div style={{ marginTop: 6, fontSize: 11, color: "var(--warning)" }}>
                  {syncState.blockedReason}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
