import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CAMPUS_TREE_CLUSTERS } from '../../data/campusLayout';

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

const ASHOKA_BOULEVARD_POINTS: Array<[number, number]> = [
  [21.5, -24],
  [21.5, -15],
  [21.5, -6],
  [21.5, 4],
  [21.5, 13],
  [-30, 34],
  [-18, 34],
  [-6, 34],
  [6, 34],
  [16, 34],
];

const SHRUB_POINTS: Array<[number, number, number]> = [
  [-6, 1, 1.1],
  [4, 1, 1.0],
  [4, 14, 1.1],
  [-6, 14, 1.2],
  [-14, 11, 0.95],
  [-18, 11, 1.0],
  [2, -18, 1.1],
  [16, -18, 0.95],
  [-29, -4, 1.0],
  [-29, -8, 1.0],
];

export const CampusTrees: React.FC<{ visible: boolean }> = ({ visible }) => {
  const trunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh | null>(null);
  const ashokaTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const ashokaCrownRef = useRef<THREE.InstancedMesh | null>(null);
  const shrubRef = useRef<THREE.InstancedMesh | null>(null);

  const trees = useMemo<TreeTransform[]>(() => {
    const rand = seededRand(130042);
    const list: TreeTransform[] = [];
    for (const cluster of CAMPUS_TREE_CLUSTERS) {
      for (let i = 0; i < cluster.count; i++) {
        const angle = rand() * Math.PI * 2;
        const r = Math.sqrt(rand());
        const x = cluster.centerX + Math.cos(angle) * cluster.radiusX * r;
        const z = cluster.centerZ + Math.sin(angle) * cluster.radiusZ * r;
        list.push({
          x,
          z,
          scale: 0.72 + rand() * 0.6,
          shade: rand(),
        });
      }
    }
    return list;
  }, []);

  useLayoutEffect(() => {
    if (!trunkRef.current || !canopyRef.current || !canopyTopRef.current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    trees.forEach((t, i) => {
      dummy.position.set(t.x, 1.0 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.rotation.set(0, t.shade * Math.PI, 0);
      dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 2.55 * t.scale, t.z);
      dummy.scale.set(t.scale * 1.12, t.scale * 0.92, t.scale * 1.12);
      dummy.updateMatrix();
      canopyRef.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, 3.45 * t.scale, t.z);
      dummy.scale.set(t.scale * 0.74, t.scale * 0.74, t.scale * 0.74);
      dummy.updateMatrix();
      canopyTopRef.current!.setMatrixAt(i, dummy.matrix);

      if (t.shade < 0.35) color.set('#2d6a4f');
      else if (t.shade < 0.7) color.set('#3b865d');
      else color.set('#52b788');
      canopyRef.current!.setColorAt(i, color);
      canopyTopRef.current!.setColorAt(i, color.clone().offsetHSL(0, 0, 0.04));
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    canopyRef.current.instanceMatrix.needsUpdate = true;
    canopyTopRef.current.instanceMatrix.needsUpdate = true;
    if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
    if (canopyTopRef.current.instanceColor) canopyTopRef.current.instanceColor.needsUpdate = true;

    // Columnar Boulevard Ashoka Trees
    if (ashokaTrunkRef.current && ashokaCrownRef.current) {
      ASHOKA_BOULEVARD_POINTS.forEach(([x, z], idx) => {
        dummy.position.set(x, 1.2, z);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        ashokaTrunkRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, 4.1, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        ashokaCrownRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      ashokaTrunkRef.current.instanceMatrix.needsUpdate = true;
      ashokaCrownRef.current.instanceMatrix.needsUpdate = true;
    }

    // Trimmed Ornamental Bushes & Hedges
    if (shrubRef.current) {
      SHRUB_POINTS.forEach(([x, z, s], idx) => {
        dummy.position.set(x, 0.42 * s, z);
        dummy.scale.set(s, s * 0.72, s);
        dummy.rotation.set(0, idx * 0.5, 0);
        dummy.updateMatrix();
        shrubRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      shrubRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [trees]);

  return (
    <group visible={visible}>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 2.0, 6]} />
        <meshStandardMaterial color="#6b4f3a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[undefined, undefined, trees.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={canopyTopRef} args={[undefined, undefined, trees.length]} castShadow>
        <dodecahedronGeometry args={[1.05, 1]} />
        <meshStandardMaterial roughness={0.82} />
      </instancedMesh>

      {/* Boulevard Ashoka Columnar Trees */}
      <instancedMesh
        ref={ashokaTrunkRef}
        args={[undefined, undefined, ASHOKA_BOULEVARD_POINTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.11, 0.16, 2.4, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={ashokaCrownRef}
        args={[undefined, undefined, ASHOKA_BOULEVARD_POINTS.length]}
        castShadow
      >
        <coneGeometry args={[1.05, 4.6, 8]} />
        <meshStandardMaterial color="#2f6f4e" roughness={0.85} />
      </instancedMesh>

      {/* Low Tropical Bushes */}
      <instancedMesh ref={shrubRef} args={[undefined, undefined, SHRUB_POINTS.length]} receiveShadow>
        <dodecahedronGeometry args={[0.72, 1]} />
        <meshStandardMaterial color="#4a935d" roughness={0.88} />
      </instancedMesh>
    </group>
  );
};
