import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

interface ParkedCarSpec {
  x: number;
  z: number;
  rotY: number;
  color: string;
}

interface StreetlightSpec {
  x: number;
  z: number;
  rotY: number;
}

// Symmetrical Rectangular Car Parking (#1 center [29, 34], 8 aligned cols x 2 facing rows)
const BAY_X_COLS = [-10.3, -7.3, -4.3, -1.3, 1.7, 4.7, 7.7, 10.7];

// Systematic Streetlights positioned along road shoulders & intersections facing inward
const STREETLIGHTS: StreetlightSpec[] = [
  // Main South Boulevard (x=-4)
  { x: -1.4, z: 45, rotY: Math.PI },
  { x: -1.4, z: 33, rotY: Math.PI },
  { x: -6.6, z: 22.5, rotY: 0 },
  { x: -1.4, z: 9, rotY: Math.PI },
  { x: -1.4, z: -7, rotY: Math.PI },
  // Forecourt (#7 Sir M V Block entrance)
  { x: -14, z: -20.5, rotY: -Math.PI / 2 },
  { x: 2, z: -20.5, rotY: -Math.PI / 2 },
  // West Loop Road facing BMSSA Block-2 (#8) & Courts (#10)
  { x: -23.8, z: -15.5, rotY: Math.PI },
  { x: -23.8, z: -4, rotY: Math.PI },
  { x: -28.8, z: 12, rotY: 0 },
  // Powerhouse Service Spur Gate
  { x: -46.5, z: 0.4, rotY: -Math.PI / 2 },
  // Central-East Avenue between BS Narayan (#2) & Sir CV Raman (#3)
  { x: 20.1, z: -6, rotY: 0 },
  { x: 24.9, z: 6, rotY: Math.PI },
  // Around #4 Cricket Ground & North Cross Road
  { x: 20.1, z: -28, rotY: 0 },
  { x: 49.6, z: -28, rotY: Math.PI },
  { x: 37, z: -17.8, rotY: Math.PI / 2 },
  // Lower Spine & Car Parking (#1) Entry/Exit
  { x: 24.5, z: 17.6, rotY: -Math.PI / 2 },
  { x: 33.5, z: 17.6, rotY: -Math.PI / 2 },
  { x: 49.6, z: 34, rotY: Math.PI },
];

const BENCHES: Array<{ x: number; z: number; rotY: number }> = [
  { x: -9.5, z: -18, rotY: Math.PI / 2 },
  { x: -12.5, z: 2, rotY: Math.PI / 2 },
  { x: -32.0, z: 36, rotY: Math.PI / 3 },
  { x: -41.0, z: 36, rotY: -Math.PI / 3 },
  { x: 2.0, z: 1, rotY: Math.PI / 2 },
  { x: 24.0, z: -24, rotY: 0 },
];

// Two-Wheelers aligned cleanly inside #12 Bike Parking bay corridor (x=-22.5, z=11..28)
const BIKE_SPOTS: Array<[number, number]> = [
  [-23.5, 11],
  [-23.5, 13.5],
  [-23.5, 16],
  [-23.5, 18.5],
  [-23.5, 21],
  [-23.5, 23.5],
  [-23.5, 26],
  [-23.5, 28.5],
  [-21.4, 11],
  [-21.4, 13.5],
  [-21.4, 16],
  [-21.4, 18.5],
  [-21.4, 21],
  [-21.4, 23.5],
  [-21.4, 26],
  [-21.4, 28.5],
];

export const CampusEnvironmentProps: React.FC<{ visible: boolean }> = ({ visible }) => {
  const lampPoleRef = useRef<THREE.InstancedMesh | null>(null);
  const lampHeadRef = useRef<THREE.InstancedMesh | null>(null);
  const carBodyRef = useRef<THREE.InstancedMesh | null>(null);
  const carCabinRef = useRef<THREE.InstancedMesh | null>(null);
  const bikeRef = useRef<THREE.InstancedMesh | null>(null);

  const parkedCars = useMemo<ParkedCarSpec[]>(() => {
    const palette = ['#e2e8f0', '#334155', '#0284c7', '#94a3b8', '#b91c1c', '#f8fafc', '#1e293b'];
    const cars: ParkedCarSpec[] = [];
    // North Bay Row (facing South toward internal aisle) & South Bay Row (facing North)
    BAY_X_COLS.forEach((lx, idx) => {
      cars.push({ x: 29 + lx, z: 34 - 6.8, rotY: 0, color: palette[idx % palette.length] });
      if (idx !== 2 && idx !== 6) {
        cars.push({
          x: 29 + lx,
          z: 34 + 6.8,
          rotY: Math.PI,
          color: palette[(idx + 3) % palette.length],
        });
      }
    });
    return cars;
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (lampPoleRef.current && lampHeadRef.current) {
      STREETLIGHTS.forEach((l, idx) => {
        dummy.position.set(l.x, 2.2, l.z);
        dummy.rotation.set(0, l.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lampPoleRef.current!.setMatrixAt(idx, dummy.matrix);

        const armOffset = 0.35;
        dummy.position.set(
          l.x + Math.cos(l.rotY) * armOffset,
          4.35,
          l.z - Math.sin(l.rotY) * armOffset
        );
        dummy.updateMatrix();
        lampHeadRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      lampPoleRef.current.instanceMatrix.needsUpdate = true;
      lampHeadRef.current.instanceMatrix.needsUpdate = true;
    }

    if (carBodyRef.current && carCabinRef.current) {
      parkedCars.forEach((car, idx) => {
        dummy.position.set(car.x, 0.42, car.z);
        dummy.rotation.set(0, car.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        carBodyRef.current!.setMatrixAt(idx, dummy.matrix);

        color.set(car.color);
        carBodyRef.current!.setColorAt(idx, color);

        dummy.position.set(car.x, 0.86, car.z);
        dummy.updateMatrix();
        carCabinRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      carBodyRef.current.instanceMatrix.needsUpdate = true;
      carCabinRef.current.instanceMatrix.needsUpdate = true;
      if (carBodyRef.current.instanceColor) carBodyRef.current.instanceColor.needsUpdate = true;
    }

    if (bikeRef.current) {
      BIKE_SPOTS.forEach(([bx, bz], idx) => {
        dummy.position.set(bx, 0.44, bz);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        bikeRef.current!.setMatrixAt(idx, dummy.matrix);
        color.set(idx % 3 === 0 ? '#0f172a' : idx % 3 === 1 ? '#475569' : '#0d9488');
        bikeRef.current!.setColorAt(idx, color);
      });
      bikeRef.current.instanceMatrix.needsUpdate = true;
      if (bikeRef.current.instanceColor) bikeRef.current.instanceColor.needsUpdate = true;
    }
  }, [parkedCars]);

  return (
    <group visible={visible}>
      {/* Warm-White LED Streetlights along Campus Roads */}
      <instancedMesh
        ref={lampPoleRef}
        args={[undefined, undefined, STREETLIGHTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.07, 0.1, 4.4, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.55} roughness={0.48} />
      </instancedMesh>
      <instancedMesh ref={lampHeadRef} args={[undefined, undefined, STREETLIGHTS.length]}>
        <boxGeometry args={[0.72, 0.14, 0.3]} />
        <meshStandardMaterial color="#fff7d6" emissive="#fde68a" emissiveIntensity={0.48} />
      </instancedMesh>

      {/* Aligned Vehicles inside Symmetrical Rectangular Car Parking (#1) */}
      <instancedMesh
        ref={carBodyRef}
        args={[undefined, undefined, parkedCars.length]}
        castShadow
      >
        <boxGeometry args={[1.6, 0.58, 3.2]} />
        <meshStandardMaterial roughness={0.38} metalness={0.38} />
      </instancedMesh>
      <instancedMesh ref={carCabinRef} args={[undefined, undefined, parkedCars.length]}>
        <boxGeometry args={[1.32, 0.44, 1.75]} />
        <meshStandardMaterial color="#1e293b" roughness={0.22} metalness={0.6} />
      </instancedMesh>

      {/* Aligned Two-Wheelers in #12 Bike Parking Bay */}
      <instancedMesh ref={bikeRef} args={[undefined, undefined, BIKE_SPOTS.length]} castShadow>
        <boxGeometry args={[0.52, 0.62, 1.45]} />
        <meshStandardMaterial roughness={0.45} metalness={0.45} />
      </instancedMesh>

      {/* Directional Campus Map Kiosk & Gate Signboard Totem */}
      <group position={[-11.5, 0, 14]} rotation={[0, 0.12, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[2.8, 1.6, 0.22]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        {[-1.0, 1.0].map((px) => (
          <mesh key={px} position={[px, 0.6, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 1.2, 6]} />
            <meshStandardMaterial color="#334155" />
          </mesh>
        ))}
      </group>

      {/* Pedestrian Benches & Waste Bins */}
      {BENCHES.map((b, i) => (
        <group key={`bench-${i}`} position={[b.x, 0, b.z]} rotation={[0, b.rotY, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[1.8, 0.4, 0.58]} />
            <meshStandardMaterial color="#78350f" roughness={0.82} />
          </mesh>
          <mesh position={[1.25, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.18, 0.68, 8]} />
            <meshStandardMaterial color="#0f766e" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
