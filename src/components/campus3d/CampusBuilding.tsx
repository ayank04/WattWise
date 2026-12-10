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
 * matching each building's distinct real-world campus geometry.
 */
function createBuildingShape(spec: BuildingLayoutSpec): THREE.Shape {
  const s = new THREE.Shape();
  const hw = spec.width / 2;
  const hd = spec.depth / 2;

  switch (spec.footprintType) {
    case 'curved_arc': {
      // CV Raman Block: elongated northern curved arc wing
      const segments = 28;
      const arcDepth = 3.4;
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
      // BSN Block: square perimeter wing framing recessed central atrium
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

    case 'multi_wing': {
      // Academic Block: flagship western multi-wing irregular landmark
      s.moveTo(-hw, -hd * 0.55);
      s.lineTo(-hw * 0.25, -hd * 0.55);
      s.lineTo(-hw * 0.25, -hd);
      s.lineTo(hw * 0.45, -hd);
      s.lineTo(hw * 0.45, -hd * 0.4);
      s.lineTo(hw, -hd * 0.4);
      s.lineTo(hw, hd * 0.45);
      s.lineTo(hw * 0.3, hd * 0.45);
      s.lineTo(hw * 0.3, hd);
      s.lineTo(-hw * 0.55, hd);
      s.lineTo(-hw * 0.55, hd * 0.35);
      s.lineTo(-hw, hd * 0.35);
      s.closePath();
      return s;
    }

    case 'stepped_auditorium': {
      // Silver Jubilee Block: distinct stepped auditorium/seminar footprint
      s.moveTo(-hw, -hd);
      s.lineTo(hw * 0.75, -hd);
      s.lineTo(hw * 0.75, -hd * 0.15);
      s.lineTo(hw, -hd * 0.15);
      s.lineTo(hw, hd * 0.75);
      s.lineTo(-hw * 0.2, hd * 0.75);
      s.lineTo(-hw * 0.2, hd);
      s.lineTo(-hw, hd);
      s.closePath();
      return s;
    }

    case 'curved_ribbon': {
      // Architecture Block: sweeping southern curved studio wing
      const segments = 28;
      const curveLift = 3.9;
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
  // Memoize procedural architectural geometries once per building spec
  const geometries = useMemo(() => {
    const baseShape = createBuildingShape(spec);

    const bodyGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: spec.height,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 0.14,
      bevelSegments: 2,
    });
    bodyGeo.rotateX(-Math.PI / 2);

    const roofGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.55,
      bevelEnabled: false,
    });
    roofGeo.rotateX(-Math.PI / 2);

    const slabGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.26,
      bevelEnabled: false,
    });
    slabGeo.rotateX(-Math.PI / 2);

    const glassBandGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 1.35,
      bevelEnabled: false,
    });
    glassBandGeo.rotateX(-Math.PI / 2);

    const plinthGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.55,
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

  // Curved structural mullion placements along CV Raman / Architecture arcs
  const curvedMullions = useMemo(() => {
    if (spec.footprintType !== 'curved_arc' && spec.footprintType !== 'curved_ribbon') return [];
    const list: Array<{ x: number; zFront: number; zBack: number; rotY: number }> = [];
    const count = 9;
    const sign = spec.footprintType === 'curved_arc' ? -3.4 : 3.9;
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
      {/* Terraced Stepped Concrete Plinth & Status Ring */}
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

      {/* Main Extruded Concrete/Painted Core */}
      <mesh geometry={geometries.bodyGeo} position={[0, 0.4, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={facadeColor}
          emissive={emissiveHex}
          emissiveIntensity={emissiveIntensity}
          roughness={0.74}
          metalness={0.06}
        />
      </mesh>

      {/* Deep Recessed Blue-Tinted Glazing Curtain Bands + Projecting Concrete Floor Slabs */}
      {floorBands.bands.map((baseY, idx) => (
        <group key={`fl-${idx}`}>
          {/* Reflective Blue-Tinted Glazing Layer */}
          <mesh
            position={[0, baseY + 1.05, 0]}
            scale={[1.007, 1, 1.007]}
            geometry={geometries.glassBandGeo}
          >
            <meshStandardMaterial
              color="#1e3a5f"
              roughness={0.18}
              metalness={0.62}
            />
          </mesh>
          {/* Projecting Architectural Slab / Chhajja Sunshade Sill */}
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

      {/* Curved Architectural Facade Fin Mullions (CV Raman & Architecture Blocks) */}
      {curvedMullions.map((m, idx) => (
        <group key={`mul-${idx}`}>
          <mesh position={[m.x, spec.height * 0.5 + 0.4, m.zFront]} rotation={[0, m.rotY, 0]} castShadow>
            <boxGeometry args={[0.42, spec.height, 0.45]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
          </mesh>
          <mesh position={[m.x, spec.height * 0.5 + 0.4, m.zBack]} rotation={[0, m.rotY, 0]} castShadow>
            <boxGeometry args={[0.42, spec.height, 0.45]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.65} />
          </mesh>
        </group>
      ))}

      {/* Perimeter Rooftop Parapet & Coping */}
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

      {/* Architectural Distinctive Details per Building */}
      {spec.footprintType === 'multi_wing' && (
        <group>
          {/* Flagship Double-Height Entrance Colonnade (Academic Block) */}
          <mesh position={[0, 4.4, spec.depth * 0.48]} castShadow>
            <boxGeometry args={[8.4, 0.5, 3.2]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          {[-3.2, 3.2].map((cx) => (
            <mesh key={cx} position={[cx, 2.2, spec.depth * 0.54]} castShadow>
              <cylinderGeometry args={[0.32, 0.36, 4.4, 12]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
            </mesh>
          ))}
          {/* Glazed Staircase Tower Projection */}
          <mesh position={[-spec.width * 0.28, spec.height * 0.54, spec.depth * 0.35]} castShadow>
            <boxGeometry args={[3.2, spec.height + 1.8, 2.8]} />
            <meshStandardMaterial color="#1e3a5f" roughness={0.2} metalness={0.65} />
          </mesh>
          {/* Dual Rooftop Solar PV Arrays + Chiller Penthouse */}
          <mesh position={[-4.5, spec.height + 1.45, -2.5]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[7.5, 0.16, 4.2]} />
            <meshStandardMaterial color="#172554" roughness={0.22} metalness={0.65} />
          </mesh>
          <mesh position={[4.8, spec.height + 1.55, 1.2]} castShadow>
            <boxGeometry args={[4.4, 1.6, 3.4]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.6} />
          </mesh>
          {/* Rooftop Overhead Water Storage Cylinders */}
          {[-7.5, -6.1].map((wx) => (
            <mesh key={wx} position={[wx, spec.height + 1.75, 2.4]} castShadow>
              <cylinderGeometry args={[0.55, 0.55, 1.6, 12]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
            </mesh>
          ))}
        </group>
      )}

      {spec.footprintType === 'courtyard_square' && (
        <group>
          {/* Glazed Central Atrium Skylight Roof */}
          <mesh position={[0, spec.height + 0.5, 0]} castShadow>
            <boxGeometry args={[spec.width * 0.38, 1.1, spec.depth * 0.38]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.18} metalness={0.55} />
          </mesh>
          {/* Front Veranda Canopy & Staircore */}
          <mesh position={[0, 2.8, spec.depth * 0.52]} castShadow>
            <boxGeometry args={[6.4, 0.4, 2.2]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
          <mesh position={[spec.width * 0.48, spec.height * 0.52, -2]} castShadow>
            <boxGeometry args={[1.6, spec.height + 0.8, 3.6]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
          </mesh>
          {/* Rooftop VRV HVAC Outdoor Condenser Rack */}
          {[-4.8, -3.2, -1.6].map((vx) => (
            <mesh key={vx} position={[vx, spec.height + 1.35, -spec.depth * 0.33]} castShadow>
              <boxGeometry args={[1.1, 0.9, 1.0]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.35} />
            </mesh>
          ))}
        </group>
      )}

      {spec.footprintType === 'curved_arc' && (
        <group>
          {/* Research Entrance Canopy */}
          <mesh position={[0, 2.9, spec.depth * 0.42]} castShadow>
            <boxGeometry args={[8.0, 0.4, 2.6]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
          {/* Laboratory Exhaust Stacks & Tilted Solar Wing */}
          {[-11, -9, -7].map((sx) => (
            <mesh key={sx} position={[sx, spec.height + 1.9, -2.5]} castShadow>
              <cylinderGeometry args={[0.35, 0.42, 2.2, 10]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[6.5, spec.height + 1.25, -2.4]} rotation={[0.2, 0, 0]} castShadow>
            <boxGeometry args={[11, 0.16, 3.4]} />
            <meshStandardMaterial color="#1e3a8a" roughness={0.25} metalness={0.6} />
          </mesh>
        </group>
      )}

      {spec.footprintType === 'stepped_auditorium' && (
        <group>
          {/* Raised Vaulted Auditorium Acoustic Shell */}
          <mesh position={[-1.4, spec.height + 1.85, -1.2]} castShadow>
            <boxGeometry args={[9.2, 2.4, 9.6]} />
            <meshStandardMaterial color="#475569" roughness={0.6} />
          </mesh>
          {/* Clerestory Ribbon & Entrance Awning */}
          <mesh position={[0, 2.7, spec.depth * 0.48]} castShadow>
            <boxGeometry args={[5.8, 0.38, 2.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.45} />
          </mesh>
        </group>
      )}

      {spec.footprintType === 'curved_ribbon' && (
        <group>
          {/* Iconic Sawtooth North-Lit Studio Skylights */}
          {[-9, -3, 3, 9].map((kx) => (
            <mesh
              key={kx}
              position={[kx, spec.height + 1.45, Math.sin(((kx + 15) / 30) * Math.PI) * -2.8]}
              rotation={[0.38, 0, 0]}
              castShadow
            >
              <boxGeometry args={[4.4, 1.35, 3.4]} />
              <meshStandardMaterial color="#bae6fd" roughness={0.2} metalness={0.5} />
            </mesh>
          ))}
          {/* Studio Workshop Awning */}
          <mesh position={[0, 2.6, spec.depth * 0.52]} castShadow>
            <boxGeometry args={[7.2, 0.36, 2.3]} />
            <meshStandardMaterial color="#334155" roughness={0.55} />
          </mesh>
        </group>
      )}
    </group>
  );
};
