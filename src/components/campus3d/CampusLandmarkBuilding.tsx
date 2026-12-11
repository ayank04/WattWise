import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { CampusLandmarkSpec } from '../../data/campusLayout';
import { SceneHtml } from './SceneHtml';

interface CampusLandmarkBuildingProps {
  spec: CampusLandmarkSpec;
  showLabel: boolean;
  isHovered: boolean;
  isSelected: boolean;
  onHoverChange: (landmarkId: string | null) => void;
  onSelect: (landmarkId: string) => void;
}

export const CampusLandmarkBuilding: React.FC<CampusLandmarkBuildingProps> = ({
  spec,
  showLabel,
  isHovered,
  isSelected,
  onHoverChange,
  onSelect,
}) => {
  const hostelGeometries = useMemo(() => {
    if (spec.footprintKind !== 'hostel_block') return null;
    const s = new THREE.Shape();
    const hw = spec.width / 2;
    const hd = spec.depth / 2;
    s.moveTo(-hw, -hd);
    s.lineTo(hw, -hd);
    s.lineTo(hw, hd);
    s.lineTo(-hw, hd);
    s.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(s, {
      depth: spec.height,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    bodyGeo.rotateX(-Math.PI / 2);

    const slabGeo = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false });
    slabGeo.rotateX(-Math.PI / 2);

    const glassGeo = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false });
    glassGeo.rotateX(-Math.PI / 2);

    const plinthGeo = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false });
    plinthGeo.rotateX(-Math.PI / 2);

    return { bodyGeo, slabGeo, glassGeo, plinthGeo };
  }, [spec]);

  useEffect(() => {
    return () => {
      if (!hostelGeometries) return;
      hostelGeometries.bodyGeo.dispose();
      hostelGeometries.slabGeo.dispose();
      hostelGeometries.glassGeo.dispose();
      hostelGeometries.plinthGeo.dispose();
    };
  }, [hostelGeometries]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverChange(spec.landmarkId);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverChange(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(spec.landmarkId);
  };

  if (spec.footprintKind === 'octagonal_pavilion') {
    return (
      <group
        position={[spec.x, 0, spec.z]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <mesh position={[0, 0.25, 0]} receiveShadow>
          <cylinderGeometry args={[5.4, 5.8, 0.5, 8]} />
          <meshStandardMaterial
            color={isSelected || isHovered ? '#0d9488' : '#cbd5e1'}
            roughness={0.85}
          />
        </mesh>
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[2.1, 2.2, 2.4, 8]} />
          <meshStandardMaterial color={spec.facadeToneHex} roughness={0.72} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const ang = (i / 8) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 4.2, 1.85, Math.sin(ang) * 4.2]}
              castShadow
            >
              <cylinderGeometry args={[0.14, 0.16, 3.1, 8]} />
              <meshStandardMaterial color="#78350f" roughness={0.8} />
            </mesh>
          );
        })}
        <mesh position={[0, 4.35, 0]} castShadow receiveShadow>
          <coneGeometry args={[5.7, 2.2, 8]} />
          <meshStandardMaterial
            color={isSelected || isHovered ? '#d97706' : '#b45309'}
            roughness={0.68}
          />
        </mesh>

        {showLabel && (
          <SceneHtml position={[0, 6.2, 0]} center>
            <button
              type="button"
              onClick={() => onSelect(spec.landmarkId)}
              className={`pointer-events-auto rounded border px-2 py-0.5 text-[10px] font-semibold shadow-sm whitespace-nowrap transition-colors ${
                isSelected
                  ? 'border-amber-400 bg-[#0B1E36] text-amber-200'
                  : 'border-amber-200 bg-white/95 text-slate-800 hover:border-amber-500'
              }`}
            >
              {spec.mapNumber} · {spec.name}
            </button>
          </SceneHtml>
        )}
      </group>
    );
  }

  const floorH = spec.height / spec.floorsVisual;
  const floorIndices = Array.from({ length: spec.floorsVisual }, (_, i) => i * floorH);

  return (
    <group
      position={[spec.x, 0, spec.z]}
      rotation={[0, spec.rotationY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      <mesh
        geometry={hostelGeometries!.plinthGeo}
        position={[0, 0.02, 0]}
        scale={[1.04, 1, 1.04]}
        receiveShadow
      >
        <meshStandardMaterial color={isSelected || isHovered ? '#0d9488' : '#94a3b8'} roughness={0.82} />
      </mesh>
      <mesh geometry={hostelGeometries!.bodyGeo} position={[0, 0.4, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          color={isSelected || isHovered ? '#ffffff' : spec.facadeToneHex}
          emissive={isSelected ? '#0d9488' : isHovered ? '#14b8a6' : '#000000'}
          emissiveIntensity={isSelected ? 0.18 : isHovered ? 0.1 : 0}
          roughness={0.74}
        />
      </mesh>

      {floorIndices.map((yBase, idx) => (
        <group key={`lfl-${idx}`}>
          <mesh
            geometry={hostelGeometries!.glassGeo}
            position={[0, yBase + 1.0, 0]}
            scale={[1.008, 1, 1.008]}
          >
            <meshStandardMaterial color="#1e3a5f" roughness={0.2} metalness={0.58} />
          </mesh>
          <mesh
            geometry={hostelGeometries!.slabGeo}
            position={[0, yBase + 0.68, 0]}
            scale={[1.024, 1, 1.024]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color={spec.trimToneHex} roughness={0.7} />
          </mesh>
        </group>
      ))}

      <mesh position={[0, spec.height + 0.95, 0]} castShadow>
        <boxGeometry args={[spec.width - 1.5, 1.1, spec.depth - 1.6]} />
        <meshStandardMaterial color="#334155" roughness={0.68} />
      </mesh>
      {[-3.5, 3.5].map((tx) => (
        <mesh key={tx} position={[tx, spec.height + 1.85, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.55, 1.1, 10]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.5} />
        </mesh>
      ))}

      {showLabel && (
        <SceneHtml position={[0, spec.height + 2.2, spec.depth * 0.35]} center>
          <button
            type="button"
            onClick={() => onSelect(spec.landmarkId)}
            className={`pointer-events-auto rounded border px-2 py-0.5 text-[10px] font-semibold shadow-sm whitespace-nowrap transition-colors ${
              isSelected
                ? 'border-sky-400 bg-[#0B1E36] text-white'
                : 'border-slate-300 bg-white/95 text-slate-800 hover:border-sky-500'
            }`}
          >
            {spec.mapNumber} · {spec.name}
          </button>
        </SceneHtml>
      )}
    </group>
  );
};
