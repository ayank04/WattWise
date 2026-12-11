import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  CAMPUS_BUILDINGS_LAYOUT,
  CAMPUS_LANDMARKS,
  CAMPUS_TREE_CLUSTERS,
  CAMPUS_TREE_ROWS,
  CAMPUS_ZONES,
} from '../../data/campusLayout';
import { CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';

function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface TreeTransform {
  x: number;
  z: number;
  scale: number;
  shade: number;
}

/**
 * Deterministic spatial exclusion check so no tree ever spawns inside building footprints,
 * entrances, road corridors, Cricket Ground (#4), Car Parking (#1), Courts (#10), or Powerhouse.
 */
function isClearForTree(x: number, z: number): boolean {
  // Exclude buildings with entrance & curved-wing margins
  for (const b of CAMPUS_BUILDINGS_LAYOUT) {
    const rotated = Math.abs(Math.sin(b.rotationY)) > 0.5;
    const extraRear = b.footprintType === 'curved_unified_bmssa' ? 3.8 : 0;
    const hw = (rotated ? b.depth : b.width) / 2 + 2.4 + extraRear;
    const hd = (rotated ? b.width : b.depth) / 2 + 2.4;
    if (Math.abs(x - b.x) < hw && Math.abs(z - b.z) < hd) return false;
  }
  for (const lm of CAMPUS_LANDMARKS) {
    const hw = lm.width / 2 + 2.2;
    const hd = lm.depth / 2 + 2.2;
    if (Math.abs(x - lm.x) < hw && Math.abs(z - lm.z) < hd) return false;
  }
  // Exclude activity zones (Cricket Ground, Car Parking, Bike Parking, Courts, Gate)
  for (const zone of CAMPUS_ZONES) {
    if (zone.kind === 'lawn') continue;
    const hw = zone.width / 2 + 1.5;
    const hd = zone.depth / 2 + 1.5;
    if (Math.abs(x - zone.x) < hw && Math.abs(z - zone.z) < hd) return false;
  }
  // Exclude Powerhouse compound
  if (
    Math.abs(x - CAMPUS_POWERHOUSE_SPEC.x) < CAMPUS_POWERHOUSE_SPEC.width / 2 + 2.0 &&
    Math.abs(z - CAMPUS_POWERHOUSE_SPEC.z) < CAMPUS_POWERHOUSE_SPEC.depth / 2 + 2.0
  ) {
    return false;
  }
  // Exclude main road avenues
  if (Math.abs(x - -4) < 2.8 && z > -24) return false; // Main boulevard
  if (Math.abs(x - 22.5) < 2.6 && z > -46 && z < 21) return false; // Central-East road
  if (Math.abs(z - 20) < 2.6 && x > -27 && x < 54) return false; // Lower spine
  if (Math.abs(z - -15.5) < 2.4 && x > -5 && x < 54) return false; // NE Cross road
  if (Math.abs(x - 52) < 2.5 && z > -46 && z < 49) return false; // East sweep
  if (Math.abs(x - -26.2) < 2.5 && z > -26 && z < 30) return false; // West loop
  if (Math.abs(z - 2.5) < 2.3 && x < -25 && x > -50) return false; // Powerhouse spur
  return true;
}

const SHRUB_POINTS: Array<[number, number, number]> = [
  [-12, 12, 1.0],
  [-12, 5, 0.95],
  [-12, -14, 1.0],
  [2.5, -2.5, 0.95],
  [2.5, 10.5, 0.95],
  [-15, -26, 0.9],
  [3, -26, 0.9],
  [18, 22.5, 1.0],
  [40, 22.5, 1.0],
];

export const CampusTrees: React.FC<{ visible: boolean }> = ({ visible }) => {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh | null>(null);
  const ashokaTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const ashokaCrownRef = useRef<THREE.InstancedMesh | null>(null);
  const shrubRef = useRef<THREE.InstancedMesh | null>(null);

  const { canopyTrees, ashokaTrees } = useMemo(() => {
    const rand = seededRand(20261211);
    const canopy: TreeTransform[] = [];
    const ashoka: Array<[number, number]> = [];

    // 1. Uniform roadside rows following CAMPUS_TREE_ROWS
    for (const row of CAMPUS_TREE_ROWS) {
      for (let i = 0; i < row.count; i++) {
        const t = row.count === 1 ? 0.5 : i / (row.count - 1);
        const x = row.start[0] + (row.end[0] - row.start[0]) * t;
        const z = row.start[1] + (row.end[1] - row.start[1]) * t;
        if (!isClearForTree(x, z)) continue;
        if (row.species === 'ashoka') {
          ashoka.push([x, z]);
        } else {
          canopy.push({ x, z, scale: 0.85 + rand() * 0.28, shade: rand() });
        }
      }
    }

    // 2. Deliberate landscaped park/buffer clusters filtered through isClearForTree
    for (const cluster of CAMPUS_TREE_CLUSTERS) {
      let placed = 0;
      let attempts = 0;
      while (placed < cluster.count && attempts < cluster.count * 4) {
        attempts++;
        const angle = rand() * Math.PI * 2;
        const r = Math.sqrt(rand());
        const x = cluster.centerX + Math.cos(angle) * cluster.radiusX * r;
        const z = cluster.centerZ + Math.sin(angle) * cluster.radiusZ * r;
        if (!isClearForTree(x, z)) continue;
        canopy.push({
          x,
          z,
          scale: 0.78 + rand() * 0.36,
          shade: rand(),
        });
        placed++;
      }
    }

    return { canopyTrees: canopy, ashokaTrees: ashoka };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (trunkRef.current && canopyRef.current && canopyTopRef.current) {
      canopyTrees.forEach((t, i) => {
        dummy.position.set(t.x, 1.0 * t.scale, t.z);
        dummy.scale.set(t.scale, t.scale, t.scale);
        dummy.rotation.set(0, t.shade * Math.PI, 0);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 2.5 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.1, t.scale * 0.9, t.scale * 1.1);
        dummy.updateMatrix();
        canopyRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 3.35 * t.scale, t.z);
        dummy.scale.set(t.scale * 0.72, t.scale * 0.72, t.scale * 0.72);
        dummy.updateMatrix();
        canopyTopRef.current!.setMatrixAt(i, dummy.matrix);

        if (t.shade < 0.35) color.set('#2d6a4f');
        else if (t.shade < 0.72) color.set('#3b7e57');
        else color.set('#4c9a6c');
        canopyRef.current!.setColorAt(i, color);
        canopyTopRef.current!.setColorAt(i, color.clone().offsetHSL(0, 0, 0.04));
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyRef.current.instanceMatrix.needsUpdate = true;
      canopyTopRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
      if (canopyTopRef.current.instanceColor) canopyTopRef.current.instanceColor.needsUpdate = true;
    }

    if (ashokaTrunkRef.current && ashokaCrownRef.current) {
      ashokaTrees.forEach(([x, z], idx) => {
        dummy.position.set(x, 1.2, z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        ashokaTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, 4.0, z);
        dummy.updateMatrix();
        ashokaCrownRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      ashokaTrunkRef.current.instanceMatrix.needsUpdate = true;
      ashokaCrownRef.current.instanceMatrix.needsUpdate = true;
    }

    if (shrubRef.current) {
      SHRUB_POINTS.forEach(([x, z, s], idx) => {
        dummy.position.set(x, 0.4 * s, z);
        dummy.scale.set(s, s * 0.72, s);
        dummy.rotation.set(0, idx * 0.4, 0);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [canopyTrees, ashokaTrees]);

  return (
    <group visible={visible}>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, Math.max(1, canopyTrees.length)]}
        castShadow
      >
        <cylinderGeometry args={[0.15, 0.22, 2.0, 6]} />
        <meshStandardMaterial color="#6b4f3a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[undefined, undefined, Math.max(1, canopyTrees.length)]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1.3, 1]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
      <instancedMesh
        ref={canopyTopRef}
        args={[undefined, undefined, Math.max(1, canopyTrees.length)]}
        castShadow
      >
        <dodecahedronGeometry args={[1.0, 1]} />
        <meshStandardMaterial roughness={0.84} />
      </instancedMesh>

      <instancedMesh
        ref={ashokaTrunkRef}
        args={[undefined, undefined, Math.max(1, ashokaTrees.length)]}
        castShadow
      >
        <cylinderGeometry args={[0.1, 0.15, 2.4, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={ashokaCrownRef}
        args={[undefined, undefined, Math.max(1, ashokaTrees.length)]}
        castShadow
      >
        <coneGeometry args={[1.0, 4.4, 8]} />
        <meshStandardMaterial color="#2f6f4e" roughness={0.85} />
      </instancedMesh>

      <instancedMesh ref={shrubRef} args={[undefined, undefined, SHRUB_POINTS.length]} receiveShadow>
        <dodecahedronGeometry args={[0.7, 1]} />
        <meshStandardMaterial color="#4a8c54" roughness={0.88} />
      </instancedMesh>
    </group>
  );
};
