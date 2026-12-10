import React from 'react';
import { CAMPUS_ROADS_AND_PATHS, CAMPUS_ZONES } from '../../data/campusLayout';

interface CampusTerrainProps {
  showLandscape: boolean;
  powerInfraView?: boolean;
}

export const CampusTerrain: React.FC<CampusTerrainProps> = ({
  showLandscape,
  powerInfraView = false,
}) => {
  const groundOpacity = powerInfraView ? 0.38 : 1;

  return (
    <group>
      {/* Main Perimeter Ground Plane (Semi-transparent cutaway when Power Infrastructure View is active) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[165, 135]} />
        <meshStandardMaterial
          color={showLandscape ? '#d9ead3' : '#e2e8f0'}
          roughness={0.95}
          transparent={powerInfraView}
          opacity={groundOpacity}
          depthWrite={!powerInfraView}
        />
      </mesh>

      {/* Inner Campus Turf Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[106, 80]} />
        <meshStandardMaterial
          color={showLandscape ? '#c6deb9' : '#e9eef4'}
          roughness={0.92}
          transparent={powerInfraView}
          opacity={powerInfraView ? 0.34 : 1}
          depthWrite={!powerInfraView}
        />
      </mesh>

      {/* Underground Sub-Layer Reference Grid Visible in Cutaway Mode */}
      {powerInfraView && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]}>
          <planeGeometry args={[124, 96]} />
          <meshStandardMaterial color="#0f172a" roughness={0.95} />
        </mesh>
      )}

      {/* Asphalt Roads with Concrete Curbs & Walkways */}
      {CAMPUS_ROADS_AND_PATHS.map((seg, idx) => {
        const isRoad = seg.kind === 'road';
        return (
          <group
            key={`road-${idx}`}
            position={[seg.x, isRoad ? 0.03 : 0.04, seg.z]}
            rotation={[0, seg.rotationY ?? 0, 0]}
          >
            {/* Outer Curb Edge */}
            {isRoad && (
              <mesh position={[0, -0.01, 0]} receiveShadow>
                <boxGeometry args={[seg.width + 0.5, 0.05, seg.depth + 0.5]} />
                <meshStandardMaterial
                  color="#94a3b8"
                  roughness={0.85}
                  transparent={powerInfraView}
                  opacity={powerInfraView ? 0.45 : 1}
                />
              </mesh>
            )}
            {/* Asphalt / Paved Surface */}
            <mesh receiveShadow>
              <boxGeometry args={[seg.width, 0.06, seg.depth]} />
              <meshStandardMaterial
                color={isRoad ? '#3b4758' : '#cbd5e1'}
                roughness={0.88}
                transparent={powerInfraView}
                opacity={powerInfraView ? 0.42 : 1}
              />
            </mesh>
          </group>
        );
      })}

      {/* Dashed Road Centerline Markings + Zebra Crosswalks */}
      {[-34, -22, -10, 2, 14, 26, 38].map((rx) => (
        <mesh key={`lane-s-${rx}`} position={[rx, 0.07, 38]}>
          <boxGeometry args={[4.5, 0.015, 0.22]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
      {[-28, -16, -4, 8, 20, 30].map((rz) => (
        <mesh key={`lane-v-${rz}`} position={[24, 0.07, rz]}>
          <boxGeometry args={[0.18, 0.015, 4.2]} />
          <meshStandardMaterial color="#fef08a" />
        </mesh>
      ))}

      {/* Pedestrian Crosswalks & Speed Breakers */}
      {[-1.2, -0.4, 0.4, 1.2].map((off) => (
        <React.Fragment key={`cw-${off}`}>
          <mesh position={[24 + off, 0.072, -14]}>
            <boxGeometry args={[0.35, 0.02, 2.2]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[24 + off, 0.072, 16]}>
            <boxGeometry args={[0.35, 0.02, 2.2]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[24, 0.09, 29]}>
        <boxGeometry args={[3.4, 0.08, 0.45]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.6} />
      </mesh>

      {/* Campus Activity Zones */}
      {CAMPUS_ZONES.map((zone) => {
        if (zone.kind === 'sports_ground') {
          return (
            <group
              key={zone.id}
              position={[zone.x, 0.04, zone.z]}
              rotation={[0, zone.rotationY ?? 0, 0]}
            >
              <mesh receiveShadow>
                <boxGeometry args={[zone.width, 0.08, zone.depth]} />
                <meshStandardMaterial color="#b45309" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.05, 0]} receiveShadow>
                <boxGeometry args={[zone.width - 3.6, 0.04, zone.depth - 3.4]} />
                <meshStandardMaterial color="#3d8c52" roughness={0.88} />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <boxGeometry args={[3.6, 0.02, 1.4]} />
                <meshStandardMaterial color="#e5d3b3" roughness={0.9} />
              </mesh>
              {/* Small Spectator Pavilion Bench */}
              <mesh position={[0, 0.55, -zone.depth * 0.55]} castShadow>
                <boxGeometry args={[7, 0.9, 1.2]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
              </mesh>
            </group>
          );
        }

        if (zone.kind === 'parking') {
          return (
            <group key={zone.id} position={[zone.x, 0.04, zone.z]}>
              <mesh receiveShadow>
                <boxGeometry args={[zone.width, 0.08, zone.depth]} />
                <meshStandardMaterial color="#475569" roughness={0.88} />
              </mesh>
              {[-6, -3, 0, 3, 6].map((offset) => (
                <mesh key={offset} position={[offset, 0.06, 0]}>
                  <boxGeometry args={[0.14, 0.02, zone.depth - 3]} />
                  <meshStandardMaterial color="#f8fafc" roughness={0.6} />
                </mesh>
              ))}
            </group>
          );
        }

        if (zone.kind === 'sports_court') {
          return (
            <group key={zone.id} position={[zone.x, 0.04, zone.z]}>
              <mesh receiveShadow>
                <boxGeometry args={[zone.width, 0.08, zone.depth]} />
                <meshStandardMaterial color="#0f766e" roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[zone.width - 1.2, 0.02, 0.14]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[0.14, 0.02, zone.depth - 1.2]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              {/* Basketball Backboards */}
              {[-zone.width * 0.45, zone.width * 0.45].map((hx) => (
                <group key={hx} position={[hx, 1.8, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.08, 0.1, 3.6, 8]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.5} />
                  </mesh>
                  <mesh position={[hx < 0 ? 0.45 : -0.45, 1.35, 0]}>
                    <boxGeometry args={[0.1, 1.1, 1.6]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.4} />
                  </mesh>
                </group>
              ))}
            </group>
          );
        }

        if (zone.kind === 'security_gate') {
          return (
            <group key={zone.id} position={[zone.x, 0.05, zone.z]}>
              {/* Security Cabin */}
              <mesh position={[-3.2, 1.35, 0]} castShadow>
                <boxGeometry args={[2.6, 2.7, 2.6]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.7} />
              </mesh>
              <mesh position={[-3.2, 2.85, 0]} castShadow>
                <boxGeometry args={[3.1, 0.35, 3.1]} />
                <meshStandardMaterial color="#0B1E36" roughness={0.5} />
              </mesh>
              {/* Gate Columns & Boom Barrier */}
              <mesh position={[-1.4, 1.6, 1.6]} castShadow>
                <boxGeometry args={[0.5, 3.2, 0.5]} />
                <meshStandardMaterial color="#cbd5e1" />
              </mesh>
              <mesh position={[2.6, 1.6, 1.6]} castShadow>
                <boxGeometry args={[0.5, 3.2, 0.5]} />
                <meshStandardMaterial color="#cbd5e1" />
              </mesh>
              <mesh position={[0.6, 1.05, 1.6]}>
                <boxGeometry args={[3.8, 0.12, 0.12]} />
                <meshStandardMaterial color="#ef4444" />
              </mesh>
            </group>
          );
        }

        // Landscaped Central Quad Lawn with Stone Border & Flowerbeds
        return (
          <group key={zone.id} position={[zone.x, 0.03, zone.z]} visible={showLandscape}>
            <mesh receiveShadow>
              <boxGeometry args={[zone.width, 0.05, zone.depth]} />
              <meshStandardMaterial
                color="#7ab972"
                roughness={0.92}
                transparent={powerInfraView}
                opacity={powerInfraView ? 0.38 : 1}
              />
            </mesh>
            {/* Central Flowerbed Planter Box */}
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.2, 0.28, 5.2]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <boxGeometry args={[4.4, 0.12, 4.4]} />
              <meshStandardMaterial color="#2d6a4f" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
