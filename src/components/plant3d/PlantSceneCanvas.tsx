import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  PROCEDURAL_MODEL_METADATA,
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

function CameraRig({
  resetSignal,
  selectedUnitId,
}: {
  resetSignal: number;
  selectedUnitId: string;
}) {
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

  useEffect(() => {
    if (!controlsRef.current) return;
    const unit = PLANT_UNITS.find((item) => item.id === selectedUnitId);
    if (!unit) return;
    const [x, y, z] = unit.position;
    const extent = Math.max(unit.size[0], unit.size[1], unit.size[2]);
    camera.position.set(x + extent * 1.25 + 2.5, y + extent * 0.75 + 2.2, z + extent * 1.35 + 3.5);
    controlsRef.current.target.set(x, y * 0.55, z);
    controlsRef.current.update();
  }, [selectedUnitId, camera]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

const steel = {
  painted: "#63707d",
  dark: "#2d3338",
  light: "#9aa5ad",
  orange: "#c66f32",
  belt: "#292a2b",
  concrete: "#85818a",
  stainless: "#b6bec2",
  insulation: "#a9a49a",
  magnetic: "#3f4c55",
};

function Box({ position, scale, color, metalness = 0.25, roughness = 0.62 }: {
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position} castShadow={false} receiveShadow={false}>
      <boxGeometry args={scale} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </mesh>
  );
}

function Cylinder({ position, args, rotation, color, metalness = 0.22, roughness = 0.58 }: {
  position: [number, number, number];
  args: [number, number, number, number];
  rotation?: [number, number, number];
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow={false} receiveShadow={false}>
      <cylinderGeometry args={args} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </mesh>
  );
}

function Frame({ w, d, h = 1.7, color = steel.dark }: { w: number; d: number; h?: number; color?: string }) {
  const x = w * 0.43;
  const z = d * 0.43;
  return (
    <group>
      {[-x, x].flatMap((px) =>
        [-z, z].map((pz) => (
          <Cylinder
            key={`${px}-${pz}`}
            position={[px, h / 2, pz]}
            args={[0.055, 0.055, h, 8]}
            color={color}
            metalness={0.4}
          />
        )),
      )}
      {[-z, z].map((pz) => (
        <Box key={`long-${pz}`} position={[0, h - 0.03, pz]} scale={[w * 0.92, 0.09, 0.09]} color={color} />
      ))}
      {[-x, x].map((px) => (
        <Box key={`cross-${px}`} position={[px, h - 0.03, 0]} scale={[0.09, 0.09, d * 0.92]} color={color} />
      ))}
    </group>
  );
}

function Motor({ position, rotation = [0, 0, 0], size = 0.35 }: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <Cylinder position={[0, 0, 0]} args={[size, size, size * 1.45, 12]} color={steel.painted} />
      {[-0.42, 0, 0.42].map((x) => (
        <Cylinder
          key={x}
          position={[x * size, 0, 0]}
          args={[size * 1.08, size * 1.08, 0.035, 12]}
          rotation={[0, 0, Math.PI / 2]}
          color={steel.dark}
        />
      ))}
      <Box position={[0, -size * 1.04, 0]} scale={[size * 1.5, 0.08, size * 1.1]} color={steel.dark} />
      <Cylinder position={[size * 0.78, 0, 0]} args={[size * 0.16, size * 0.16, size * 0.35, 10]} rotation={[0, 0, Math.PI / 2]} color={steel.light} />
    </group>
  );
}

function Platform({ w, d, y = 1.9 }: { w: number; d: number; y?: number }) {
  return (
    <group>
      <Box position={[0, y, 0]} scale={[w, 0.08, d]} color="#4b5052" metalness={0.45} />
      {[-d * 0.48, d * 0.48].map((z) =>
        [-w * 0.48, w * 0.48].map((x) => (
          <Cylinder key={`${x}-${z}`} position={[x, y - 0.08, z]} args={[0.04, 0.04, 0.16, 8]} color={steel.light} />
        )),
      )}
      {[-d * 0.48, d * 0.48].map((z) => (
        <group key={z}>
          <Cylinder position={[0, y + 0.38, z]} args={[0.025, 0.025, 0.7, 8]} color={steel.light} />
          <Cylinder position={[-w * 0.44, y + 0.38, z]} args={[0.025, 0.025, 0.7, 8]} color={steel.light} />
          <Cylinder position={[w * 0.44, y + 0.38, z]} args={[0.025, 0.025, 0.7, 8]} color={steel.light} />
          <Box position={[0, y + 0.72, z]} scale={[w * 0.95, 0.045, 0.045]} color={steel.light} />
          <Box position={[0, y + 0.38, z]} scale={[w * 0.95, 0.045, 0.045]} color={steel.light} />
        </group>
      ))}
    </group>
  );
}

function makeLabelTexture(label: string, selected: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = selected ? "rgba(112, 40, 80, 0.96)" : "rgba(29, 27, 33, 0.94)";
  context.strokeStyle = selected ? "#ff9a55" : "rgba(255,255,255,0.18)";
  context.lineWidth = 4;
  context.beginPath();
  context.roundRect(4, 4, 504, 120, 18);
  context.fill();
  context.stroke();
  context.fillStyle = "#f7f3f7";
  context.font = "700 34px Segoe UI, Arial";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, 256, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

function UnitLabel({ unit, selected }: { unit: PlantUnitSpec; selected: boolean }) {
  const texture = useMemo(
    () => makeLabelTexture(`${unit.tag}  ${unit.name}`, selected),
    [unit.tag, unit.name, selected],
  );
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return (
    <sprite position={[0, unit.size[1] * 0.82 + 1.25, 0]} scale={[3.8, 0.95, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

function EquipmentModel({ unit, lowQuality }: { unit: PlantUnitSpec; lowQuality: boolean }) {
  const [w, h, d] = unit.size;
  switch (unit.geometry) {
    case "hopper":
      return (
        <group>
          <Frame w={w} d={d} h={h * 0.48} />
          <Cylinder position={[0, h * 0.58, 0]} args={[w * 0.52, w * 0.23, h * 0.62, 10]} color={steel.painted} />
          <Box position={[0, h * 0.88, 0]} scale={[w * 0.88, 0.12, d * 0.88]} color={steel.light} />
          <Cylinder position={[0, h * 0.24, 0]} args={[w * 0.12, w * 0.12, h * 0.28, 10]} color={steel.dark} />
          {!lowQuality && (
            <>
              <Cylinder position={[w * 0.28, h * 0.94, d * 0.28]} args={[0.03, 0.03, h * 0.32, 8]} rotation={[0, 0, 0]} color={steel.light} />
              <Cylinder position={[-w * 0.28, h * 0.94, d * 0.28]} args={[0.03, 0.03, h * 0.32, 8]} color={steel.light} />
              <Box position={[0, h * 1.1, d * 0.28]} scale={[w * 0.58, 0.035, 0.035]} color={steel.light} />
            </>
          )}
        </group>
      );
    case "mill":
      return (
        <group>
          <Frame w={w} d={d} h={h * 0.55} />
          <Cylinder position={[0, h * 0.62, 0]} args={[h * 0.44, h * 0.44, w, 16]} rotation={[0, 0, Math.PI / 2]} color={steel.painted} />
          {[-w * 0.38, w * 0.38].map((x) => (
            <Cylinder key={x} position={[x, h * 0.62, 0]} args={[h * 0.48, h * 0.48, 0.12, 16]} rotation={[0, 0, Math.PI / 2]} color={steel.dark} />
          ))}
          <Cylinder position={[w * 0.65, h * 0.62, 0]} args={[h * 0.14, h * 0.14, w * 0.22, 12]} rotation={[0, 0, Math.PI / 2]} color={steel.light} />
          <Cylinder position={[w * 0.82, h * 0.44, 0]} args={[h * 0.14, h * 0.14, h * 0.28, 12]} rotation={[0, 0, 0]} color={steel.dark} />
          <Motor position={[w * 0.82, h * 0.28, d * 0.36]} rotation={[0, 0, Math.PI / 2]} size={h * 0.16} />
          {!lowQuality && (
            <>
              <Box position={[0, h * 1.02, 0]} scale={[w * 0.72, 0.04, 0.14]} color={steel.light} />
              <Cylinder position={[0, h * 1.17, 0]} args={[h * 0.16, h * 0.16, h * 0.42, 10]} color={steel.orange} />
            </>
          )}
        </group>
      );
    case "separator":
      if (unit.id === "mag_sep_dry") {
        return (
          <group>
            <Frame w={w} d={d} h={h * 0.55} />
            <Box position={[0, h * 0.72, 0]} scale={[w * 0.86, h * 0.2, d * 0.74]} color={steel.light} />
            <Cylinder position={[0, h * 0.92, d * 0.08]} args={[h * 0.32, h * 0.32, w * 0.82, 14]} rotation={[0, 0, Math.PI / 2]} color={steel.magnetic} />
            {[-w * 0.38, w * 0.38].map((x) => (
              <Cylinder key={x} position={[x, h * 0.92, d * 0.08]} args={[h * 0.36, h * 0.36, 0.08, 14]} rotation={[0, 0, Math.PI / 2]} color={steel.dark} />
            ))}
            <Box position={[0, h * 1.18, -d * 0.3]} scale={[w * 0.72, h * 0.14, d * 0.12]} color={steel.painted} />
            <Motor position={[w * 0.62, h * 0.72, d * 0.35]} size={h * 0.16} />
            {!lowQuality && <Platform w={w * 1.05} d={d * 0.82} y={h * 0.5} />}
          </group>
        );
      }
      return (
        <group>
          <Frame w={w} d={d} h={h * 0.5} />
          <Cylinder position={[0, h * 0.58, 0]} args={[w * 0.36, w * 0.36, h * 0.72, 16]} rotation={[0, 0, Math.PI / 2]} color={steel.stainless} metalness={0.55} />
          <Cylinder position={[0, h * 0.58, 0]} args={[w * 0.24, w * 0.24, h * 0.78, 14]} rotation={[0, 0, Math.PI / 2]} color={steel.magnetic} />
          <Box position={[-w * 0.48, h * 0.72, 0]} scale={[w * 0.12, h * 0.38, d * 0.72]} color={steel.painted} />
          <Box position={[w * 0.48, h * 0.72, 0]} scale={[w * 0.12, h * 0.38, d * 0.72]} color={steel.painted} />
          <Cylinder position={[-w * 0.62, h * 1.12, d * 0.2]} args={[h * 0.09, h * 0.09, h * 0.45, 10]} color={steel.orange} />
          <Motor position={[w * 0.58, h * 0.42, d * 0.38]} size={h * 0.15} />
          {!lowQuality && <Platform w={w * 1.05} d={d * 0.88} y={h * 0.42} />}
        </group>
      );
    case "reactor":
      return (
        <group>
          <Frame w={w} d={d} h={h * 0.42} />
          <Cylinder position={[0, h * 0.55, 0]} args={[w * 0.42, w * 0.42, h * 0.72, 16]} color={steel.stainless} metalness={0.48} />
          <Cylinder position={[0, h * 0.94, 0]} args={[w * 0.42, w * 0.12, h * 0.22, 16]} color={steel.light} />
          <Cylinder position={[0, h * 0.16, 0]} args={[w * 0.12, w * 0.42, h * 0.22, 16]} color={steel.light} />
          {[-w * 0.52, w * 0.52].map((x) => (
            <Box key={x} position={[x, h * 0.18, 0]} scale={[w * 0.12, h * 0.34, d * 0.48]} color={steel.dark} />
          ))}
          <Cylinder position={[0, h * 1.12, 0]} args={[w * 0.09, w * 0.09, h * 0.28, 10]} color={steel.orange} />
          <Cylinder position={[w * 0.46, h * 0.82, d * 0.12]} args={[w * 0.07, w * 0.07, h * 0.24, 10]} rotation={[Math.PI / 2, 0, 0]} color={steel.orange} />
          {!lowQuality && (
            <>
              <Platform w={w * 1.15} d={d * 1.15} y={h * 0.68} />
              <Motor position={[w * 0.62, h * 0.99, 0]} rotation={[0, 0, Math.PI / 2]} size={h * 0.11} />
            </>
          )}
        </group>
      );
    case "autoclave":
      return (
        <group>
          <Frame w={w} d={d} h={h * 0.38} />
          <Cylinder position={[0, h * 0.56, 0]} args={[w * 0.44, w * 0.44, h * 0.62, 18]} color={steel.stainless} metalness={0.5} />
          <Cylinder position={[0, h * 0.93, 0]} args={[w * 0.44, w * 0.18, h * 0.24, 18]} color={steel.stainless} />
          <Cylinder position={[0, h * 0.14, 0]} args={[w * 0.18, w * 0.44, h * 0.22, 18]} color={steel.stainless} />
          {[-w * 0.5, w * 0.5].map((x) => (
            <Cylinder key={x} position={[x, h * 0.16, 0]} args={[w * 0.055, w * 0.055, h * 0.32, 8]} color={steel.dark} />
          ))}
          <Cylinder position={[0, h * 1.14, 0]} args={[w * 0.12, w * 0.12, h * 0.28, 12]} color={steel.orange} />
          <Cylinder position={[w * 0.5, h * 0.66, d * 0.18]} args={[w * 0.07, w * 0.07, h * 0.22, 10]} rotation={[0, 0, Math.PI / 2]} color={steel.orange} />
          {!lowQuality && <Platform w={w * 1.18} d={d * 1.12} y={h * 0.72} />}
        </group>
      );
    case "kiln":
      return (
        <group rotation={[0, 0, -0.13]}>
          <Frame w={w} d={d} h={h * 0.42} />
          <Cylinder position={[0, h * 0.78, 0]} args={[h * 0.44, h * 0.44, w, 18]} rotation={[0, 0, Math.PI / 2]} color={steel.insulation} />
          {[-w * 0.34, w * 0.34].map((x) => (
            <group key={x}>
              <Cylinder position={[x, h * 0.78, 0]} args={[h * 0.54, h * 0.54, 0.12, 18]} rotation={[0, 0, Math.PI / 2]} color={steel.dark} />
              <Cylinder position={[x, h * 0.46, d * 0.42]} args={[h * 0.12, h * 0.12, h * 0.08, 12]} rotation={[Math.PI / 2, 0, 0]} color={steel.light} />
            </group>
          ))}
          <Cylinder position={[-w * 0.58, h * 0.78, 0]} args={[h * 0.19, h * 0.19, w * 0.22, 12]} rotation={[0, 0, Math.PI / 2]} color={steel.orange} />
          <Motor position={[w * 0.64, h * 0.42, d * 0.38]} rotation={[0, 0, Math.PI / 2]} size={h * 0.15} />
        </group>
      );
    case "thickener":
      return (
        <group>
          <Cylinder position={[0, h * 0.25, 0]} args={[w * 0.5, w * 0.44, h * 0.5, 18]} color={steel.concrete} metalness={0.05} />
          <Cylinder position={[0, h * 0.56, 0]} args={[w * 0.46, w * 0.46, h * 0.16, 18]} color={steel.painted} metalness={0.32} />
          <Box position={[0, h * 0.95, 0]} scale={[w * 0.92, 0.08, 0.09]} color={steel.light} />
          <Cylinder position={[0, h * 0.72, 0]} args={[0.055, 0.055, h * 0.42, 10]} color={steel.dark} />
          <Cylinder position={[0, h * 1.08, 0]} args={[h * 0.14, h * 0.14, h * 0.18, 12]} color={steel.painted} />
          <Motor position={[0, h * 1.22, d * 0.24]} size={h * 0.11} />
          {!lowQuality && (
            <>
              {[-w * 0.36, w * 0.36].map((x) => (
                <Box key={x} position={[x, h * 0.22, d * 0.38]} scale={[0.06, h * 0.44, 0.06]} color={steel.light} />
              ))}
              <Cylinder position={[w * 0.5, h * 0.62, d * 0.1]} args={[0.055, 0.055, h * 0.32, 8]} rotation={[0, 0, Math.PI / 2]} color={steel.light} />
            </>
          )}
        </group>
      );
    case "storage":
    default:
      if (unit.id === "fe_concentrate") {
        return (
          <group>
            <Box position={[0, h * 0.18, 0]} scale={[w, h * 0.36, d]} color="#4a5850" />
            <Cylinder position={[-w * 0.24, h * 0.68, 0]} args={[w * 0.22, w * 0.22, h * 0.66, 14]} color="#5d7567" />
            <Cylinder position={[w * 0.24, h * 0.68, 0]} args={[w * 0.22, w * 0.22, h * 0.66, 14]} color="#5d7567" />
            <Cylinder position={[0, h * 1.04, 0]} args={[w * 0.07, w * 0.07, h * 0.25, 10]} color={steel.orange} />
            {!lowQuality && <Platform w={w * 0.94} d={d * 0.86} y={h * 0.72} />}
          </group>
        );
      }
      return (
        <group>
          <Box position={[0, h * 0.2, 0]} scale={[w, h * 0.4, d]} color="#5e555c" />
          <Box position={[0, h * 0.56, 0]} scale={[w * 0.88, h * 0.34, d * 0.88]} color="#75666e" />
          <Cylinder position={[w * 0.38, h * 0.86, d * 0.38]} args={[w * 0.09, w * 0.09, h * 0.38, 10]} color={steel.orange} />
          {!lowQuality && <Frame w={w * 0.9} d={d * 0.9} h={h * 0.48} color={steel.dark} />}
        </group>
      );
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
  const [hovered, setHovered] = useState(false);
  const opacity = active ? 1 : 0.34;

  return (
    <group
      position={unit.position}
      userData={{
        illustrative: true,
        representation: PROCEDURAL_MODEL_METADATA.representation,
        modelOrigin: PROCEDURAL_MODEL_METADATA.origin,
        modelLicense: PROCEDURAL_MODEL_METADATA.license,
        unitId: unit.id,
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      <mesh position={[0, -unit.position[1] + 0.04, 0]} receiveShadow={false}>
        <boxGeometry args={[unit.size[0] + 0.55, 0.08, unit.size[2] + 0.55]} />
        <meshStandardMaterial
          color={selected ? "#702850" : active ? "#302b36" : "#211e25"}
          roughness={0.9}
          metalness={0.05}
          transparent={!active}
          opacity={opacity * 0.75}
        />
      </mesh>

      <group>
        <EquipmentModel unit={unit} lowQuality={lowQuality} />
      </group>

      {selected && (
        <mesh position={[0, -unit.position[1] + 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(unit.size[0], unit.size[2]) * 0.68, Math.max(unit.size[0], unit.size[2]) * 0.78, 24]} />
          <meshBasicMaterial color="#ff9a55" side={THREE.DoubleSide} transparent opacity={0.95} />
        </mesh>
      )}

      {(selected || hovered) && <UnitLabel unit={unit} selected={selected} />}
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
  const conveyorPoints =
    stream.id === "s-feed-prep"
      ? stream.waypoints
      : null;

  return (
    <group>
      {conveyorPoints && (
        <group>
          {conveyorPoints.slice(0, -1).map((point, index) => {
            const next = conveyorPoints[index + 1];
            const start = new THREE.Vector3(...point);
            const end = new THREE.Vector3(...next);
            const mid = start.clone().add(end).multiplyScalar(0.5);
            const length = start.distanceTo(end);
            const direction = end.clone().sub(start).normalize();
            const quaternion = new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(1, 0, 0),
              direction,
            );
            return (
              <group key={index}>
                <mesh position={mid} quaternion={quaternion}>
                  <boxGeometry args={[length, 0.12, 0.82]} />
                  <meshStandardMaterial color={active ? steel.belt : "#343136"} roughness={0.82} metalness={0.12} />
                </mesh>
                {[-0.34, 0.34].map((zOffset) => (
                  <mesh key={zOffset} position={[mid.x, mid.y + 0.22, mid.z + zOffset]} quaternion={quaternion}>
                    <boxGeometry args={[length, 0.06, 0.06]} />
                    <meshStandardMaterial color={steel.light} metalness={0.55} roughness={0.45} />
                  </mesh>
                ))}
                {[-0.2, 0.2].map((zOffset) =>
                  [-length * 0.38, length * 0.38].map((xOffset) => (
                    <mesh
                      key={`${zOffset}-${xOffset}`}
                      position={[mid.x + xOffset, mid.y - 0.28, mid.z + zOffset]}
                    >
                      <cylinderGeometry args={[0.055, 0.055, 0.55, 8]} />
                      <meshStandardMaterial color={steel.dark} metalness={0.4} roughness={0.6} />
                    </mesh>
                  )),
                )}
              </group>
            );
          })}
        </group>
      )}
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

      {!lowQuality && (
        <group>
          <group position={[0.8, 0.08, -6.7]}>
            <Box position={[0, 0.18, 0]} scale={[16, 0.08, 0.42]} color="#4a464e" />
            {[-7, -4.5, -2, 0.5, 3, 5.5, 8].map((x) => (
              <Cylinder key={x} position={[x, 0.38, 0]} args={[0.035, 0.035, 0.55, 8]} color={steel.light} />
            ))}
          </group>
          <group position={[-3.8, 0.12, 6.2]} rotation={[0, Math.PI / 2, 0]}>
            <Box position={[0, 0.16, 0]} scale={[9.5, 0.08, 0.38]} color="#46424a" />
            {[-4, -2, 0, 2, 4].map((z) => (
              <Cylinder key={z} position={[z, 0.38, 0]} args={[0.035, 0.035, 0.5, 8]} color={steel.light} />
            ))}
          </group>
        </group>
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

      <CameraRig resetSignal={resetSignal} selectedUnitId={selectedUnitId} />
      <SceneStatsReporter
        selectedRoute={selectedRoute}
        quality={quality}
        onMetrics={onMetrics}
      />
    </Canvas>
  );
}
