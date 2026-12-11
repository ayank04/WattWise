import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { SceneHtml } from './SceneHtml';
import { CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';
import type { PowerhouseLiveTelemetry } from './campusStatusUtils';

interface CampusPowerhouseProps {
  telemetry: PowerhouseLiveTelemetry;
  showLabel: boolean;
  isHovered: boolean;
  isSelected: boolean;
  onHoverChange: (hovered: boolean) => void;
  onSelect: () => void;
}

export const CampusPowerhouse: React.FC<CampusPowerhouseProps> = ({
  telemetry,
  showLabel,
  isHovered,
  isSelected,
  onHoverChange,
  onSelect,
}) => {
  // Overhead incoming utility conductors curving from outer West portal (-66, 5.2, 2.5)
  // to West-facing intake gantry (local +6.4 inside PI-rotated compound)
  const intakeLines = useMemo(() => {
    const startX = -(CAMPUS_POWERHOUSE_SPEC.utilityIntakePoint[0] - CAMPUS_POWERHOUSE_SPEC.x);
    const startY = CAMPUS_POWERHOUSE_SPEC.utilityIntakePoint[1];
    const startZ = -(CAMPUS_POWERHOUSE_SPEC.utilityIntakePoint[2] - CAMPUS_POWERHOUSE_SPEC.z);

    return [-1.1, 0, 1.1].map((zOff) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(startX, startY, startZ + zOff),
        new THREE.Vector3((startX + 6.4) * 0.5, 4.1, startZ * 0.4 + zOff * 0.6),
        new THREE.Vector3(6.4, 4.6, zOff * 0.7),
      ]);
      return new THREE.TubeGeometry(curve, 16, 0.055, 6, false);
    });
  }, []);

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverChange(true);
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverChange(false);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  const highlightHex = isSelected
    ? '#06b6d4'
    : isHovered
      ? '#0d9488'
      : telemetry.overallStatusColorHex;

  return (
    <group
      position={[CAMPUS_POWERHOUSE_SPEC.x, 0, CAMPUS_POWERHOUSE_SPEC.z]}
      rotation={[0, Math.PI, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* Concrete Substation Foundation Pad & Earthing Grid Strip */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <boxGeometry args={[CAMPUS_POWERHOUSE_SPEC.width, 0.24, CAMPUS_POWERHOUSE_SPEC.depth]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
      </mesh>
      {/* Interactive Highlight Ring */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry
          args={[CAMPUS_POWERHOUSE_SPEC.width + 0.8, 0.08, CAMPUS_POWERHOUSE_SPEC.depth + 0.8]}
        />
        <meshStandardMaterial
          color={highlightHex}
          emissive={isSelected || isHovered ? highlightHex : '#000000'}
          emissiveIntensity={isSelected ? 0.55 : isHovered ? 0.35 : 0}
          roughness={0.65}
        />
      </mesh>
      {/* Copper Earthing Perimeter Grid Visual */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[CAMPUS_POWERHOUSE_SPEC.width - 0.8, 0.03, CAMPUS_POWERHOUSE_SPEC.depth - 0.8]} />
        <meshStandardMaterial color="#b45309" roughness={0.5} metalness={0.7} wireframe />
      </mesh>

      {/* Perimeter Protective Fence Posts & Rails (with Gate Opening West) */}
      {[-7.7, -3.8, 0, 3.8, 7.7].map((fx) => (
        <React.Fragment key={`fp-${fx}`}>
          <mesh position={[fx, 0.9, -6.7]}>
            <cylinderGeometry args={[0.05, 0.06, 1.6, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.5} />
          </mesh>
          <mesh position={[fx, 0.9, 6.7]}>
            <cylinderGeometry args={[0.05, 0.06, 1.6, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.5} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[0, 1.4, -6.7]}>
        <boxGeometry args={[15.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#64748b" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.4, 6.7]}>
        <boxGeometry args={[15.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#64748b" metalness={0.6} />
      </mesh>
      {/* Dedicated Eastern Entrance Gate Pillars Facing Powerhouse Service Road */}
      {[-1.9, 1.9].map((gz) => (
        <mesh key={`gate-p-${gz}`} position={[-7.3, 1.1, gz]} castShadow>
          <boxGeometry args={[0.35, 2.2, 0.35]} />
          <meshStandardMaterial color="#facc15" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[-7.3, 2.25, 0]} castShadow>
        <boxGeometry args={[0.25, 0.45, 4.2]} />
        <meshStandardMaterial color="#0B1E36" roughness={0.5} />
      </mesh>
      {/* Hazard Warning Sign Plates */}
      <mesh position={[-7.85, 1.15, -3.2]}>
        <boxGeometry args={[0.08, 0.55, 0.8]} />
        <meshStandardMaterial color="#facc15" roughness={0.45} />
      </mesh>
      <mesh position={[-7.85, 1.15, 3.2]}>
        <boxGeometry args={[0.08, 0.55, 0.8]} />
        <meshStandardMaterial color="#facc15" roughness={0.45} />
      </mesh>

      {/* A. UTILITY INTAKE ZONE: 11 kV Gantry Portal & Insulators */}
      <group position={[6.4, 0.24, 0]}>
        {[-2.2, 2.2].map((gz) => (
          <mesh key={gz} position={[0, 2.4, gz]} castShadow>
            <boxGeometry args={[0.25, 4.8, 0.25]} />
            <meshStandardMaterial color="#64748b" metalness={0.65} roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[0.3, 0.28, 5.2]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        {/* Porcelain Disc Insulator Strings */}
        {[-1.4, 0, 1.4].map((iz) => (
          <mesh key={iz} position={[-0.25, 4.15, iz]} castShadow>
            <cylinderGeometry args={[0.16, 0.22, 0.65, 8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.25} />
          </mesh>
        ))}
        {/* Incoming Utility Metering Kiosk */}
        <mesh position={[-0.4, 1.05, 3.4]} castShadow>
          <boxGeometry args={[1.2, 2.1, 1.1]} />
          <meshStandardMaterial color="#334155" roughness={0.5} />
        </mesh>
      </group>

      {/* Incoming Overhead 11 kV Conductors */}
      {intakeLines.map((geo, idx) => (
        <mesh key={`intake-${idx}`} geometry={geo}>
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}

      {/* B. TRANSFORMER YARD: Two Detailed Step-Down Transformers on Plinths */}
      {[-1.9, 1.9].map((tz, tIdx) => (
        <group key={`xfmr-${tIdx}`} position={[2.6, 0.24, tz]}>
          {/* Plinth & Gravel Bund */}
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[3.1, 0.28, 2.7]} />
            <meshStandardMaterial color="#64748b" roughness={0.9} />
          </mesh>
          {/* Main Transformer Steel Tank */}
          <mesh position={[0, 1.25, 0]} castShadow>
            <boxGeometry args={[1.95, 1.95, 1.65]} />
            <meshStandardMaterial color="#3b4d63" roughness={0.45} metalness={0.55} />
          </mesh>
          {/* Cylindrical Oil Conservator Drum */}
          <mesh position={[0.25, 2.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 1.35, 12]} />
            <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.55} />
          </mesh>
          {/* Cooling Radiator Fin Array */}
          {[-0.65, -0.32, 0, 0.32, 0.65].map((fz) => (
            <mesh key={fz} position={[0, 1.2, fz * 1.35]} castShadow>
              <boxGeometry args={[2.35, 1.35, 0.08]} />
              <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.5} />
            </mesh>
          ))}
          {/* Triple HV Porcelain Bushings */}
          {[-0.45, 0, 0.45].map((bz) => (
            <mesh key={bz} position={[0.45, 2.45, bz]}>
              <cylinderGeometry args={[0.07, 0.11, 0.65, 8]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.25} />
            </mesh>
          ))}
          {/* Copper LV Terminal Busbars to Switchgear Building */}
          <mesh position={[-1.4, 2.0, 0]}>
            <boxGeometry args={[1.2, 0.14, 0.85]} />
            <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* C. SWITCHGEAR & CONTROL ROOM BUILDING (West Side of Compound) */}
      <group position={[-3.2, 0.24, 0]}>
        <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.8, 4.0, 9.2]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
        </mesh>
        {/* Parapet Roof Trim & Rooftop Louvered Exhaust Hoods */}
        <mesh position={[0, 4.15, 0]} castShadow>
          <boxGeometry args={[6.1, 0.3, 9.5]} />
          <meshStandardMaterial color="#0B1E36" roughness={0.55} />
        </mesh>
        {[-2.2, 2.2].map((lz) => (
          <mesh key={lz} position={[0, 4.55, lz]} castShadow>
            <boxGeometry args={[1.6, 0.55, 1.6]} />
            <meshStandardMaterial color="#64748b" metalness={0.45} />
          </mesh>
        ))}
        {/* Control Room Observation Glazing & Visible Indoor Switchgear Bay Strip */}
        <mesh position={[-2.94, 2.15, 0]}>
          <boxGeometry args={[0.08, 1.4, 5.4]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.18} metalness={0.7} />
        </mesh>
        {/* HT/LT Switchgear Cabinet Exterior Bays + Illuminated Status Indicators */}
        {[-2.6, -1.3, 0, 1.3, 2.6].map((bz) => (
          <mesh key={bz} position={[2.95, 1.15, bz]} castShadow>
            <boxGeometry args={[0.45, 2.1, 1.05]} />
            <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.45} />
          </mesh>
        ))}
        {/* Main Distribution Bus Trunking Descending into Feeder Trench (-X side) */}
        <mesh position={[-3.35, 0.55, -1.6]} castShadow>
          <boxGeometry args={[1.1, 1.25, 3.8]} />
          <meshStandardMaterial
            color="#0d9488"
            emissive="#06b6d4"
            emissiveIntensity={0.28}
            metalness={0.65}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* D. BACKUP POWER & UPS AREA: 500 kVA Conceptual DG Enclosure + UPS Shelter */}
      <group position={[2.4, 0.24, -4.9]}>
        {/* Acoustic DG Canopy (Illustrative / Institution Reference) */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <boxGeometry args={[4.8, 2.2, 2.2]} />
          <meshStandardMaterial color="#0f766e" roughness={0.55} metalness={0.35} />
        </mesh>
        {/* Exhaust Silencer Pipe */}
        <mesh position={[-1.4, 2.6, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 1.1, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        {/* UPS & ATS Battery Cabinet */}
        <mesh position={[3.6, 0.95, 0]} castShadow>
          <boxGeometry args={[1.8, 1.9, 2.0]} />
          <meshStandardMaterial color="#475569" roughness={0.55} metalness={0.4} />
        </mesh>
      </group>

      {/* Powerhouse Floating Nameplate */}
      {showLabel && (
        <SceneHtml position={[0, 6.2, 0]} center distanceFactor={80} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`pointer-events-auto rounded-md border px-2.5 py-1 text-[10px] font-bold shadow-md whitespace-nowrap transition-colors ${
              isSelected
                ? 'border-cyan-400 bg-[#0B1E36] text-cyan-200'
                : 'border-amber-400/70 bg-[#0B1E36]/95 text-white hover:border-cyan-400'
            }`}
          >
            ⚡ POWERHOUSE · {telemetry.totalCampusDemandKw} kW (SIMULATED)
          </button>
        </SceneHtml>
      )}
    </group>
  );
};
