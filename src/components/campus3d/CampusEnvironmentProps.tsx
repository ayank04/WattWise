import React, { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

const PARKED_CARS: Array<{ x: number; z: number; color: string }> = [
  { x: 29, z: -26, color: '#e2e8f0' },
  { x: 32, z: -26, color: '#334155' },
  { x: 35, z: -26, color: '#0ea5e9' },
  { x: 38, z: -26, color: '#94a3b8' },
  { x: 29, z: -20, color: '#dc2626' },
  { x: 32, z: -20, color: '#f8fafc' },
  { x: 38, z: -20, color: '#1e293b' },
];

const STREETLIGHTS: Array<[number, number]> = [
  [21.8, -28],
  [21.8, -14],
  [21.8, 0],
  [21.8, 14],
  [21.8, 28],
  [-24, 35.2],
  [-6, 35.2],
  [12, 35.2],
  [36, 35.2],
];

const BENCHES: Array<{ x: number; z: number; rotY: number }> = [
  { x: -7.5, z: 4, rotY: Math.PI / 2 },
  { x: 5.5, z: 4, rotY: -Math.PI / 2 },
  { x: -1, z: 14.5, rotY: 0 },
  { x: 9, z: -18, rotY: 0 },
];

export const CampusEnvironmentProps: React.FC<{ visible: boolean }> = ({ visible }) => {
  const lampPoleRef = useRef<THREE.InstancedMesh | null>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh | null>(null);
  const carBodyRef = useRef<THREE.InstancedMesh | null>(null);
  const carCabinRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (lampPoleRef.current && lampHeadRef.current) {
      STREETLIGHTS.forEach(([x, z], idx) => {
        dummy.position.set(x, 2.2, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lampPoleRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x + 0.35, 4.35, z);
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }

    if (carBodyRef.current && carCabinRef.current) {
      PARKED_CARS.forEach((car, idx) => {
        dummy.position.set(car.x, 0.42, car.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carBodyRef.current!.setMatrixAt(idx, dummy.matrix);

        color.set(car.color);
        carBodyRef.current!.setColorAt(idx, color);

        dummy.position.set(car.x, 0.88, car.z);
        dummy.updateMatrix();
        carCabinRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      carBodyRef.current.instanceMatrix.needsUpdate = true;
      carCabinRef.current.instanceMatrix.needsUpdate = true;
      if (carBodyRef.current.instanceColor) carBodyRef.current.instanceColor.needsUpdate = true;
    }
  }, []);

  return (
    <group visible={visible}>
      {/* Instanced Roadside LED Streetlamps */}
      <instancedMesh
        ref={lampPoleRef}
        args={[undefined, undefined, STREETLIGHTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.45} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, STREETLIGHTS.length]}>
        <boxGeometry args={[0.75, 0.14, 0.32]} />
        <meshStandardMaterial color="#fef08a" emissive="#facc15" emissiveIntensity={0.45} />
      </instancedMesh>

      {/* Instanced Parked Vehicles in NE Parking Area */}
      <instancedMesh
        ref={carBodyRef}
        args={[undefined, undefined, PARKED_CARS.length]}
        castShadow
      >
        <boxGeometry args={[1.65, 0.62, 3.4]} />
        <meshStandardMaterial roughness={0.35} metalness={0.4} />
      </instancedMesh>
      <instancedMesh ref={carCabinRef} args={[undefined, undefined, PARKED_CARS.length]}>
        <boxGeometry args={[1.38, 0.48, 1.85]} />
        <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.65} />
      </instancedMesh>

      {/* Two-Wheeler Bay Canopy Row */}
      <group position={[41.5, 0.08, -23]}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[2.4, 0.1, 8.5]} />
          <meshStandardMaterial color="#0d9488" roughness={0.5} />
        </mesh>
        {[-3.2, -1.6, 0, 1.6, 3.2].map((bz) => (
          <mesh key={bz} position={[0, 0.45, bz]}>
            <boxGeometry args={[1.4, 0.65, 0.45]} />
            <meshStandardMaterial color="#334155" roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* Quad Pedestrian Benches */}
      {BENCHES.map((b, i) => (
        <mesh key={`bench-${i}`} position={[b.x, 0.35, b.z]} rotation={[0, b.rotY, 0]} castShadow>
          <boxGeometry args={[1.8, 0.42, 0.58]} />
          <meshStandardMaterial color="#78350f" roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
};
