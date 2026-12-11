import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { BuildingLayoutSpec } from '../../data/campusLayout';
import type { BuildingLiveTelemetry, CampusLayersState } from './campusStatusUtils';

interface CampusBuildingProps {
  spec: BuildingLayoutSpec;
  telemetry: BuildingLiveTelemetry;
  layers: CampusLayersState;
  isHovered: boolean;
  isSelected: boolean;
  isHighlightedFeeder?: boolean;
  onHoverChange: (buildingId: string | null) => void;
  onSelect: (buildingId: string) => void;
}

/**
 * Generates an extruded architectural Shape footprint (in XZ plane after -PI/2 X rotation)
 * tailored to each official BMSIT&M building's real massing.
 */
function createBuildingShape(spec: BuildingLayoutSpec): THREE.Shape {
  const s = new THREE.Shape();
  const hw = spec.width / 2;
  const hd = spec.depth / 2;

  switch (spec.footprintType) {
    case 'curved_arc': {
      // #3 Sir CV Raman Block: curved eastern wing
      const segments = 28;
      const arcDepth = 3.2;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -hw + t * spec.width;
        const z = -hd + Math.sin(t * Math.PI) * -arcDepth;
        if (i === 0) s.moveTo(x, -z);
        else s.lineTo(x, -z);
      }
      for (let i = segments; i >= 0; i--) {
        const t = i / segments;
        const x = -hw + t * spec.width;
        const z = hd + Math.sin(t * Math.PI) * -arcDepth;
        s.lineTo(x, -z);
      }
      s.closePath();
      return s;
    }

    case 'courtyard_square': {
      // #2 B S Narayan Block: rectangular perimeter framing central glazed courtyard atrium
      s.moveTo(-hw, -hd);
      s.lineTo(hw, -hd);
      s.lineTo(hw, hd);
      s.lineTo(-hw, hd);
      s.closePath();
      const hole = new THREE.Path();
      const ch = hw * 0.36;
      const cd = hd * 0.36;
      hole.moveTo(-ch, -cd);
      hole.lineTo(ch, -cd);
      hole.lineTo(ch, cd);
      hole.lineTo(-ch, cd);
      hole.closePath();
      s.holes.push(hole);
      return s;
    }

    case 'crescent_academic': {
      // #7 Sir M V Block: rectangular core with projecting south-facing semicircular crescent facade
      const segs = 26;
      s.moveTo(-hw, -hd);
      s.lineTo(hw, -hd);
      s.lineTo(hw, hd * 0.35);
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const x = hw - t * spec.width;
        const z = hd * 0.35 + Math.sin(t * Math.PI) * (hd * 0.85);
        s.lineTo(x, -z);
      }
      s.lineTo(-hw, -hd);
      s.closePath();
      return s;
    }

    case 'stepped_auditorium': {
      // #6 Silver Jubilee Block: stepped northern symposium/gym massing
      s.moveTo(-hw, -hd);
      s.lineTo(hw, -hd);
      s.lineTo(hw, hd * 0.55);
      s.lineTo(hw * 0.48, hd * 0.55);
      s.lineTo(hw * 0.48, hd);
      s.lineTo(-hw * 0.48, hd);
      s.lineTo(-hw * 0.48, hd * 0.55);
      s.lineTo(-hw, hd * 0.55);
      s.closePath();
      return s;
    }

    case 'curved_unified_bmssa': {
      // #8 Unified Curved BMSSA Block-2: inward-facing concave crescent opening East toward central campus
      const segments = 32;
      const curveLift = 3.8;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const x = -hw + t * spec.width;
        const z = -hd + Math.sin(t * Math.PI) * curveLift;
        if (i === 0) s.moveTo(x, -z);
        else s.lineTo(x, -z);
      }
      for (let i = segments; i >= 0; i--) {
        const t = i / segments;
        const x = -hw + t * spec.width;
        const z = hd + Math.sin(t * Math.PI) * curveLift;
        s.lineTo(x, -z);
      }
      s.closePath();
      return s;
    }
  }
}

export const CampusBuilding: React.FC<CampusBuildingProps> = ({
  spec,
  telemetry,
  layers,
  isHovered,
  isSelected,
  isHighlightedFeeder = false,
  onHoverChange,
  onSelect,
}) => {
  const geometries = useMemo(() => {
    const baseShape = createBuildingShape(spec);

    const bodyGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: spec.height,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    bodyGeo.rotateX(-Math.PI / 2);

    const roofGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.52,
      bevelEnabled: false,
    });
    roofGeo.rotateX(-Math.PI / 2);

    const slabGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.25,
      bevelEnabled: false,
    });
    slabGeo.rotateX(-Math.PI / 2);

    const glassBandGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 1.32,
      bevelEnabled: false,
    });
    glassBandGeo.rotateX(-Math.PI / 2);

    const plinthGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.52,
      bevelSegments: 1,
    });
    plinthGeo.rotateX(-Math.PI / 2);

    return { bodyGeo, roofGeo, slabGeo, glassBandGeo, plinthGeo };
  }, [spec]);

  useEffect(() => {
    return () => {
      geometries.bodyGeo.dispose();
      geometries.roofGeo.dispose();
      geometries.slabGeo.dispose();
      geometries.glassBandGeo.dispose();
      geometries.plinthGeo.dispose();
    };
  }, [geometries]);

  const facadeColor = useMemo(() => {
    if (layers.energyIntensity) return telemetry.energyIntensityColorHex;
    if (isSelected || isHovered || isHighlightedFeeder) return '#ffffff';
    return spec.facadeToneHex;
  }, [
    layers.energyIntensity,
    telemetry.energyIntensityColorHex,
    isSelected,
    isHovered,
    isHighlightedFeeder,
    spec.facadeToneHex,
  ]);

  const roofAccentColor = useMemo(() => {
    if (layers.energyIntensity) return telemetry.energyIntensityColorHex;
    if (layers.anomalies && telemetry.statusTone !== 'teal') return telemetry.statusColorHex;
    return spec.trimToneHex;
  }, [
    layers.energyIntensity,
    layers.anomalies,
    telemetry.energyIntensityColorHex,
    telemetry.statusTone,
    telemetry.statusColorHex,
    spec.trimToneHex,
  ]);

  const emissiveHex =
    isSelected || isHighlightedFeeder
      ? telemetry.statusColorHex
      : isHovered
        ? '#0d9488'
        : '#000000';
  const emissiveIntensity =
    isSelected || isHighlightedFeeder ? 0.22 : isHovered ? 0.16 : 0;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverChange(spec.buildingId);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(spec.buildingId);
  };

  const floorBands = useMemo(() => {
    const bands: number[] = [];
    const floorH = spec.height / spec.floorsVisual;
    for (let f = 0; f < spec.floorsVisual; f++) {
      bands.push(Number((f * floorH).toFixed(2)));
    }
    return { bands, floorH };
  }, [spec.height, spec.floorsVisual]);

  // Curved structural mullion fins along Sir CV Raman (#3) & Unified BMSSA Block-2 (#8)
  const curvedMullions = useMemo(() => {
    if (
      spec.footprintType !== 'curved_arc' &&
      spec.footprintType !== 'curved_unified_bmssa'
    ) {
      return [];
    }
    const list: Array<{ x: number; zFront: number; zBack: number; rotY: number }> = [];
    const count = spec.footprintType === 'curved_unified_bmssa' ? 11 : 9;
    const sign = spec.footprintType === 'curved_unified_bmssa' ? 3.8 : -3.2;
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const x = -spec.width / 2 + t * spec.width;
      const zCurve = Math.sin(t * Math.PI) * sign;
      const slope = (Math.PI / spec.width) * Math.cos(t * Math.PI) * sign;
      list.push({
        x,
        zFront: zCurve + spec.depth / 2 + 0.16,
        zBack: zCurve - spec.depth / 2 - 0.16,
        rotY: -Math.atan(slope),
      });
    }
    return list;
  }, [spec]);

  return (
    <group
      position={[spec.x, 0, spec.z]}
      rotation={[0, spec.rotationY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Stepped Concrete Plinth & Status Outline */}
      <mesh geometry={geometries.plinthGeo} position={[0, 0.02, 0]} receiveShadow>
        <meshStandardMaterial
          color={isSelected || isHovered || isHighlightedFeeder ? telemetry.statusColorHex : '#94a3b8'}
          emissive={
            isSelected || isHovered || isHighlightedFeeder ? telemetry.statusColorHex : '#000000'
          }
          emissiveIntensity={isSelected || isHighlightedFeeder ? 0.45 : isHovered ? 0.28 : 0}
          roughness={0.78}
        />
      </mesh>

      {/* Main Architectural Core */}
      <mesh geometry={geometries.bodyGeo} position={[0, 0.4, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={facadeColor}
          emissive={emissiveHex}
          emissiveIntensity={emissiveIntensity}
          roughness={0.74}
          metalness={0.06}
        />
      </mesh>

      {/* Recessed Blue-Tinted Glazing Window Rows + Projecting Floor Slabs */}
      {floorBands.bands.map((baseY, idx) => (
        <group key={`fl-${idx}`}>
          <mesh
            position={[0, baseY + 1.05, 0]}
            scale={[1.007, 1, 1.007]}
            geometry={geometries.glassBandGeo}
          >
            <meshStandardMaterial color="#1e3a5f" roughness={0.18} metalness={0.62} />
          </mesh>
          <mesh
            position={[0, baseY + 0.72, 0]}
            scale={[1.022, 1, 1.022]}
            geometry={geometries.slabGeo}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={spec.trimToneHex} roughness={0.68} metalness={0.1} />
          </mesh>
        </group>
      ))}

      {/* Curved Architectural Facade Mullions & Columns */}
      {curvedMullions.map((m, idx) => (
        <group key={`mul-${idx}`}>
          <mesh
            position={[m.x, spec.height * 0.5 + 0.4, m.zFront]}
            rotation={[0, m.rotY, 0]}
            castShadow
          >
            <boxGeometry args={[0.38, spec.height, 0.42]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
          </mesh>
          <mesh
            position={[m.x, spec.height * 0.5 + 0.4, m.zBack]}
            rotation={[0, m.rotY, 0]}
            castShadow
          >
            <boxGeometry args={[0.38, spec.height, 0.42]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Continuous Perimeter Roof Parapet */}
      <mesh
        geometry={geometries.roofGeo}
        position={[0, spec.height + 0.42, 0]}
        scale={[1.015, 1, 1.015]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={roofAccentColor}
          emissive={
            layers.anomalies && telemetry.statusTone !== 'teal' ? telemetry.statusColorHex : '#000000'
          }
          emissiveIntensity={layers.anomalies && telemetry.statusTone !== 'teal' ? 0.18 : 0}
          roughness={0.62}
        />
      </mesh>

      {/* #7 Sir M V Block (linked telemetry BLD-ACA): Crescent Colonnade Portico + Rooftop Utilities */}
      {spec.footprintType === 'crescent_academic' && (
        <group>
          <mesh position={[0, 4.6, spec.depth * 0.58]} castShadow>
            <boxGeometry args={[10.8, 0.52, 2.8]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          {[-4.2, -1.4, 1.4, 4.2].map((cx) => (
            <mesh key={cx} position={[cx, 2.4, spec.depth * 0.66]} castShadow>
              <cylinderGeometry args={[0.26, 0.3, 4.4, 10]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, spec.height + 1.15, -1]} castShadow>
            <boxGeometry args={[12.8, 1.1, 4.2]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.62} />
          </mesh>
          <mesh position={[-7.5, spec.height + 1.1, -1.2]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[5.5, 0.14, 2.8]} />
            <meshStandardMaterial color="#172554" roughness={0.22} metalness={0.65} />
          </mesh>
        </group>
      )}

      {/* #2 B S Narayan Block (BSN): Glazed Atrium, Green Terrace Strip + Both Road Entrances */}
      {spec.footprintType === 'courtyard_square' && (
        <group>
          <mesh position={[0, spec.height + 0.52, 0]} castShadow>
            <boxGeometry args={[spec.width * 0.42, 0.9, spec.depth * 0.44]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.18} metalness={0.55} />
          </mesh>
          <mesh position={[0, spec.height + 0.58, spec.depth * 0.34]} receiveShadow>
            <boxGeometry args={[spec.width * 0.52, 0.35, spec.depth * 0.18]} />
            <meshStandardMaterial color="#4a935d" roughness={0.88} />
          </mesh>
          {/* Main Approach Canopy (West facing Boulevard) & East Service Entrance facing CV Raman */}
          <mesh position={[-spec.width * 0.53, 2.9, 0]} castShadow>
            <boxGeometry args={[2.4, 0.42, 7.0]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[spec.width * 0.53, 2.8, 0]} castShadow>
            <boxGeometry args={[2.0, 0.38, 5.4]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[0, spec.height + 1.25, -spec.depth * 0.36]} castShadow>
            <boxGeometry args={[4.4, 1.1, 2.2]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* #3 Sir CV Raman Block: Stepped Green South Terrace + Research Entrance Facing BSN Block */}
      {spec.footprintType === 'curved_arc' && (
        <group>
          <mesh position={[-spec.width * 0.34, spec.height + 0.56, 0]} receiveShadow>
            <boxGeometry args={[spec.width * 0.26, 0.35, spec.depth - 1.2]} />
            <meshStandardMaterial color="#4a935d" roughness={0.88} />
          </mesh>
          {/* Research Entrance Portico facing West toward B S Narayan Block across Road */}
          <mesh position={[0, 3.0, -spec.depth * 0.54]} castShadow>
            <boxGeometry args={[7.4, 0.42, 2.4]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          {[-4, -2, 0].map((sx) => (
            <mesh key={sx} position={[sx, spec.height + 1.65, -2.0]} castShadow>
              <cylinderGeometry args={[0.3, 0.36, 1.9, 10]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[5.2, spec.height + 1.15, -1.6]} rotation={[0.2, 0, 0]} castShadow>
            <boxGeometry args={[8.5, 0.16, 3.2]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.25} metalness={0.6} />
          </mesh>
        </group>
      )}

      {/* #6 Silver Jubilee Block: Raised Auditorium Core */}
      {spec.footprintType === 'stepped_auditorium' && (
        <group>
          <mesh position={[0, spec.height + 1.65, -0.8]} castShadow>
            <boxGeometry args={[10.5, 2.2, 6.2]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>
          <mesh position={[0, 2.8, spec.depth * 0.5]} castShadow>
            <boxGeometry args={[6.2, 0.38, 2.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* #8 Unified Curved BMSSA Block-2: Inward-Facing Concave Crescent Wing */}
      {spec.footprintType === 'curved_unified_bmssa' && (
        <group>
          {/* Curved Studio Skylight Clerestory Boxes Aligned Along Inward Crescent Spine */}
          {[-0.3, -0.1, 0.1, 0.3].map((frac) => {
            const zSpine = Math.sin((frac + 0.5) * Math.PI) * 3.8;
            const slope = (Math.PI / spec.width) * Math.cos((frac + 0.5) * Math.PI) * 3.8;
            return (
              <mesh
                key={frac}
                position={[frac * spec.width, spec.height + 1.15, zSpine]}
                rotation={[0.25, -Math.atan(slope), 0]}
                castShadow
              >
                <boxGeometry args={[4.2, 1.0, 3.0]} />
                <meshStandardMaterial color="#bae6fd" roughness={0.2} metalness={0.5} />
              </mesh>
            );
          })}
          {/* Green Studio Terrace Section along South Wing Arm */}
          <mesh position={[-spec.width * 0.32, spec.height + 0.58, 2.0]} receiveShadow>
            <boxGeometry args={[spec.width * 0.24, 0.35, spec.depth - 1.8]} />
            <meshStandardMaterial color="#4d9b58" roughness={0.88} />
          </mesh>
          {/* Main Entrance Colonnade Canopy Inside Concave Forecourt (Facing East toward Campus Road) */}
          <mesh position={[0, 3.2, -2.0]} castShadow>
            <boxGeometry args={[8.4, 0.45, 3.2]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          {[-3.0, 3.0].map((cx) => (
            <mesh key={cx} position={[cx, 1.7, -3.1]} castShadow>
              <cylinderGeometry args={[0.26, 0.3, 3.2, 10]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
