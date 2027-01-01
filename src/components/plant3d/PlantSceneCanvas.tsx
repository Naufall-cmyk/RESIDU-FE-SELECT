import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  PLANT_UNITS,
  PROCESS_STREAMS,
  STREAM_LEGEND,
  type PlantUnitSpec,
  type ProcessStreamSpec,
  type RouteKey,
} from "../../data/plantLayout";

export type QualityMode = "balanced" | "low";

export interface SceneMetrics {
  meshes: number;
  triangles: number;
  drawCalls: number;
  activeStreams: number;
}

interface PlantSceneCanvasProps {
  selectedRoute: RouteKey;
  selectedUnitId: string;
  onSelectUnit: (unitId: string) => void;
  quality: QualityMode;
  animateFlow: boolean;
  resetSignal: number;
  onMetrics?: (metrics: SceneMetrics) => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.5, 11.5, 16.5);
const DEFAULT_TARGET = new THREE.Vector3(0.2, 0.9, 0.3);

function CameraRig({ resetSignal }: { resetSignal: number }) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minPolarAngle = 0.2;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();
    controlsRef.current = controls;

    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl.domElement]);

  useEffect(() => {
    if (resetSignal === 0) return;
    camera.position.copy(DEFAULT_CAMERA_POS);
    if (controlsRef.current) {
      controlsRef.current.target.copy(DEFAULT_TARGET);
      controlsRef.current.update();
    }
  }, [resetSignal, camera]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

function UnitGeometry({ kind, size }: { kind: PlantUnitSpec["geometry"]; size: [number, number, number] }) {
  const [w, h, d] = size;
  switch (kind) {
    case "hopper":
      return <cylinderGeometry args={[w * 0.56, w * 0.24, h, 8]} />;
    case "mill":
      return <cylinderGeometry args={[h * 0.48, h * 0.48, w, 12]} />;
    case "kiln":
      return <cylinderGeometry args={[h * 0.46, h * 0.46, w, 12]} />;
    case "reactor":
    case "autoclave":
      return <cylinderGeometry args={[w * 0.48, w * 0.48, h, 12]} />;
    case "thickener":
      return <cylinderGeometry args={[w * 0.5, w * 0.36, h * 0.7, 14]} />;
    case "separator":
    case "storage":
    default:
      return <boxGeometry args={[w, h, d]} />;
  }
}

function PlantUnitMesh({
  unit,
  active,
  selected,
  lowQuality,
  onSelect,
}: {
  unit: PlantUnitSpec;
  active: boolean;
  selected: boolean;
  lowQuality: boolean;
  onSelect: () => void;
}) {
  const rotated = unit.geometry === "mill" || unit.geometry === "kiln";
  const baseColor = selected
    ? "#d94a9b"
    : active
      ? unit.zone === "Head-End"
        ? "#ff9a55"
        : unit.zone === "Back-End"
          ? unit.id === "fe_concentrate"
            ? "#65c995"
            : "#e87991"
          : "#8f6aa8"
      : "#3b3641";

  const opacity = active ? 1 : 0.36;

  return (
    <group position={unit.position}>
      {/* Floor footprint pad */}
      <mesh position={[0, -unit.position[1] + 0.04, 0]} receiveShadow={false}>
        <boxGeometry args={[unit.size[0] + 0.45, 0.08, unit.size[2] + 0.45]} />
        {lowQuality ? (
          <meshBasicMaterial
            color={selected ? "#d94a9b" : active ? "#2d2834" : "#221f26"}
            transparent={!active}
            opacity={active ? 1 : 0.45}
          />
        ) : (
          <meshStandardMaterial
            color={selected ? "#702850" : active ? "#302b36" : "#211e25"}
            roughness={0.9}
            metalness={0.05}
            transparent={!active}
            opacity={active ? 1 : 0.45}
          />
        )}
      </mesh>

      {/* Main low-poly process unit body */}
      <mesh
        rotation={rotated ? [0, 0, Math.PI / 2] : [0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <UnitGeometry kind={unit.geometry} size={unit.size} />
        {lowQuality ? (
          <meshBasicMaterial
            color={baseColor}
            transparent={!active}
            opacity={opacity}
          />
        ) : (
          <meshStandardMaterial
            color={baseColor}
            roughness={selected ? 0.32 : 0.58}
            metalness={selected ? 0.35 : 0.2}
            emissive={selected ? "#6e1c4a" : active ? "#1c1522" : "#000000"}
            emissiveIntensity={selected ? 0.55 : 0.15}
            transparent={!active}
            opacity={opacity}
          />
        )}
      </mesh>

      {/* Crisp selection beacon ring (low-poly torus, no glow shaders) */}
      {selected && (
        <mesh position={[0, -unit.position[1] + 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(unit.size[0], unit.size[2]) * 0.62, Math.max(unit.size[0], unit.size[2]) * 0.72, 24]} />
          <meshBasicMaterial color="#ff9a55" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function StreamLine({
  stream,
  active,
  lowQuality,
  animateFlow,
}: {
  stream: ProcessStreamSpec;
  active: boolean;
  lowQuality: boolean;
  animateFlow: boolean;
}) {
  const pulseRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef((stream.id.charCodeAt(2) % 10) / 10);

  const { curve, tubeGeo } = useMemo(() => {
    const pts = stream.waypoints.map((w) => new THREE.Vector3(w[0], w[1], w[2]));
    const c = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.15);
    const radius = active ? 0.085 : 0.04;
    const segments = lowQuality ? 10 : 18;
    const radialSegments = lowQuality ? 5 : 6;
    const geo = new THREE.TubeGeometry(c, segments, radius, radialSegments, false);
    return { curve: c, tubeGeo: geo };
  }, [stream.waypoints, active, lowQuality]);

  useEffect(() => {
    return () => {
      tubeGeo.dispose();
    };
  }, [tubeGeo]);

  useFrame((_, delta) => {
    if (!active || !animateFlow || !pulseRef.current) return;
    progressRef.current = (progressRef.current + Math.min(delta, 0.05) * 0.34) % 1;
    const pos = curve.getPointAt(progressRef.current);
    pulseRef.current.position.copy(pos);
  });

  const color = active ? STREAM_LEGEND[stream.kind].color : "#3e3945";

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshBasicMaterial
          color={color}
          transparent={!active}
          opacity={active ? 0.92 : 0.25}
        />
      </mesh>
      {active && animateFlow && (
        <mesh ref={pulseRef}>
          <sphereGeometry args={[0.17, 8, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  );
}

function SceneStatsReporter({
  selectedRoute,
  quality,
  onMetrics,
}: {
  selectedRoute: RouteKey;
  quality: QualityMode;
  onMetrics?: (metrics: SceneMetrics) => void;
}) {
  const { scene, gl } = useThree();

  useEffect(() => {
    if (!onMetrics) return;
    let meshes = 0;
    let triangles = 0;
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshes += 1;
        const geo = obj.geometry;
        if (geo.index) {
          triangles += Math.round(geo.index.count / 3);
        } else {
          const pos = geo.getAttribute("position");
          if (pos) triangles += Math.round(pos.count / 3);
        }
      }
    });
    const activeStreams = PROCESS_STREAMS.filter((s) =>
      s.routes.includes(selectedRoute),
    ).length;

    onMetrics({
      meshes,
      triangles,
      drawCalls: gl.info.render.calls,
      activeStreams,
    });
  }, [scene, gl, selectedRoute, quality, onMetrics]);

  return null;
}

export function PlantSceneCanvas({
  selectedRoute,
  selectedUnitId,
  onSelectUnit,
  quality,
  animateFlow,
  resetSignal,
  onMetrics,
}: PlantSceneCanvasProps) {
  const lowQuality = quality === "low";

  return (
    <Canvas
      dpr={lowQuality ? 1 : [1, 1.5]}
      camera={{
        position: [
          DEFAULT_CAMERA_POS.x,
          DEFAULT_CAMERA_POS.y,
          DEFAULT_CAMERA_POS.z,
        ],
        fov: 42,
        near: 0.5,
        far: 90,
      }}
      gl={{
        antialias: !lowQuality,
        powerPreference: "low-power",
      }}
      shadows={false}
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={["#161419"]} />

      {/* Minimal light rig: no shadows, no volumetric effects */}
      <ambientLight intensity={lowQuality ? 1.0 : 0.72} />
      {!lowQuality && (
        <>
          <directionalLight position={[10, 16, 10]} intensity={0.85} color="#f5edf7" />
          <directionalLight position={[-10, 8, -8]} intensity={0.35} color="#ffcea8" />
        </>
      )}

      {/* Ground slab */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 16]} />
        <meshBasicMaterial color="#1d1a21" />
      </mesh>
      {!lowQuality && (
        <gridHelper args={[28, 14, "#3b3542", "#28242e"]} position={[0, 0.01, 0]} />
      )}

      {/* Process streams */}
      {PROCESS_STREAMS.map((stream) => (
        <StreamLine
          key={stream.id}
          stream={stream}
          active={stream.routes.includes(selectedRoute)}
          lowQuality={lowQuality}
          animateFlow={animateFlow}
        />
      ))}

      {/* Process units */}
      {PLANT_UNITS.map((unit) => (
        <PlantUnitMesh
          key={unit.id}
          unit={unit}
          active={unit.routes.includes(selectedRoute)}
          selected={unit.id === selectedUnitId}
          lowQuality={lowQuality}
          onSelect={() => onSelectUnit(unit.id)}
        />
      ))}

      <CameraRig resetSignal={resetSignal} />
      <SceneStatsReporter
        selectedRoute={selectedRoute}
        quality={quality}
        onMetrics={onMetrics}
      />
    </Canvas>
  );
}
