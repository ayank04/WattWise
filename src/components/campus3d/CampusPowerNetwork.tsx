import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { FeederLiveTelemetry } from './campusStatusUtils';

interface CampusPowerNetworkProps {
  feeders: FeederLiveTelemetry[];
  showInfra: boolean;
  showPowerFlow: boolean;
  highlightedFeederId: string | null;
  onSelectFeeder?: (feederId: string, buildingId: string) => void;
}

const PULSES_PER_FEEDER = 10;

interface FeederCurveBundle {
  feederId: string;
  buildingId: string;
  curve: THREE.CatmullRomCurve3;
  tubeGeo: THREE.TubeGeometry;
}

const FeederPulseStream: React.FC<{
  bundle: FeederCurveBundle;
  feeder: FeederLiveTelemetry;
  visible: boolean;
}> = ({ bundle, feeder, visible }) => {
  const instRef = useRef<THREE.InstancedMesh | null>(null);
  const progressRef = useRef<number[]>(
    Array.from({ length: PULSES_PER_FEEDER }, (_, idx) => idx / PULSES_PER_FEEDER)
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const pointVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!instRef.current || !visible) return;
    const active = feeder.flowActive && feeder.pulseSpeed > 0;
    const dt = Math.min(delta, 0.05);

    for (let i = 0; i < PULSES_PER_FEEDER; i++) {
      if (active) {
        progressRef.current[i] = (progressRef.current[i] + dt * feeder.pulseSpeed) % 1;
      }
      // If meter is offline, stop flow visually before the final building meter segment
      const u = active ? progressRef.current[i] : (i / PULSES_PER_FEEDER) * 0.72;
      bundle.curve.getPointAt(u, pointVec);

      const scale = active
        ? 0.24 + Math.min(0.18, feeder.demandKw / 160)
        : 0.14;
      dummy.position.copy(pointVec);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      instRef.current.setMatrixAt(i, dummy.matrix);
    }
    instRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={instRef}
      args={[undefined, undefined, PULSES_PER_FEEDER]}
      visible={visible}
    >
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        color={feeder.flowColorHex}
        emissive={feeder.flowColorHex}
        emissiveIntensity={feeder.flowActive ? 1.45 : 0.25}
        roughness={0.2}
      />
    </instancedMesh>
  );
};

export const CampusPowerNetwork: React.FC<CampusPowerNetworkProps> = ({
  feeders,
  showInfra,
  showPowerFlow,
  highlightedFeederId,
  onSelectFeeder,
}) => {
  const bundles = useMemo<FeederCurveBundle[]>(() => {
    return feeders.map((f) => {
      const vecs = f.spec.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(vecs, false, 'catmullrom', 0.18);
      const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.18, 8, false);
      return {
        feederId: f.spec.feederId,
        buildingId: f.spec.destinationBuildingId,
        curve,
        tubeGeo,
      };
    });
  }, [feeders.map((f) => f.spec.feederId).join('|')]);

  useEffect(() => {
    return () => {
      bundles.forEach((b) => b.tubeGeo.dispose());
    };
  }, [bundles]);

  const anyVisible = showInfra || showPowerFlow || Boolean(highlightedFeederId);
  if (!anyVisible) return null;

  return (
    <group>
      {/* Powerhouse Main Underground Distribution Bus Chamber */}
      <mesh position={[28.2, -0.5, 23.4]} receiveShadow>
        <boxGeometry args={[1.4, 0.65, 4.4]} />
        <meshStandardMaterial
          color="#0d9488"
          emissive="#06b6d4"
          emissiveIntensity={0.45}
          metalness={0.5}
        />
      </mesh>

      {bundles.map((bundle) => {
        const feeder = feeders.find((f) => f.spec.feederId === bundle.feederId);
        if (!feeder) return null;
        const isHighlighted = highlightedFeederId === bundle.feederId;

        return (
          <group key={bundle.feederId}>
            {/* Protective Underground Cable Trench & Insulated Feeder Tube */}
            <mesh
              geometry={bundle.tubeGeo}
              onClick={(e) => {
                e.stopPropagation();
                onSelectFeeder?.(bundle.feederId, bundle.buildingId);
              }}
            >
              <meshStandardMaterial
                color={isHighlighted ? '#ffffff' : feeder.flowColorHex}
                emissive={feeder.flowColorHex}
                emissiveIntensity={
                  isHighlighted
                    ? 0.9
                    : feeder.hasHighAnomaly
                      ? 0.55
                      : feeder.flowActive
                        ? 0.35
                        : 0.08
                }
                roughness={0.35}
                metalness={0.3}
              />
            </mesh>

            {/* Concrete Inspection Chambers / Junction Boxes along Feeder Route */}
            {feeder.spec.junctions.map((jb) => (
              <group key={jb.id} position={[jb.x, -0.58, jb.z]}>
                <mesh receiveShadow>
                  <boxGeometry args={[1.25, 0.45, 1.25]} />
                  <meshStandardMaterial color="#475569" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.25, 0]}>
                  <boxGeometry args={[0.92, 0.06, 0.92]} />
                  <meshStandardMaterial
                    color={feeder.flowColorHex}
                    emissive={feeder.flowColorHex}
                    emissiveIntensity={0.25}
                  />
                </mesh>
              </group>
            ))}

            {/* Animated Demand-Reactive Simulated Power Flow Pulses */}
            <FeederPulseStream
              bundle={bundle}
              feeder={feeder}
              visible={showPowerFlow || isHighlighted}
            />
          </group>
        );
      })}
    </group>
  );
};
