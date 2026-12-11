import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  CAMPUS_ROAD_CURVES,
  CAMPUS_ROADS_AND_PATHS,
  CAMPUS_ZONES,
  type RoadCurveSpec,
} from '../../data/campusLayout';

interface CampusTerrainProps {
  showLandscape: boolean;
  powerInfraView?: boolean;
}

/**
 * Generates a continuous flat ribbon mesh along a CatmullRomCurve3 in XZ so intersections
 * and sweeping campus bends connect seamlessly.
 */
function buildRoadRibbonGeometry(spec: RoadCurveSpec): THREE.BufferGeometry {
  const curvePts = spec.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.35);
  const steps = Math.max(28, spec.points.length * 12);
  const halfW = spec.width / 2;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const normalX = -tangent.z;
    const normalZ = tangent.x;

    positions.push(pt.x - normalX * halfW, 0, pt.z - normalZ * halfW);
    positions.push(pt.x + normalX * halfW, 0, pt.z + normalZ * halfW);
    uvs.push(0, t * 10, 1, t * 10);

    if (i < steps) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const CampusTerrain: React.FC<CampusTerrainProps> = ({
  showLandscape,
  powerInfraView = false,
}) => {
  const groundOpacity = powerInfraView ? 0.36 : 1;

  const roadGeometries = useMemo(
    () =>
      CAMPUS_ROAD_CURVES.map((curve) => ({
        spec: curve,
        geo: buildRoadRibbonGeometry(curve),
        kerbGeo: buildRoadRibbonGeometry({ ...curve, width: curve.width + 0.65 }),
      })),
    []
  );

  useEffect(() => {
    return () => {
      roadGeometries.forEach((r) => {
        r.geo.dispose();
        r.kerbGeo.dispose();
      });
    };
  }, [roadGeometries]);

  return (
    <group>
      {/* Surrounding Terrain Perimeter */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow>
        <planeGeometry args={[210, 175]} />
        <meshStandardMaterial
          color={showLandscape ? '#c6d5bb' : '#e2e8f0'}
          roughness={0.95}
          transparent={powerInfraView}
          opacity={groundOpacity}
          depthWrite={!powerInfraView}
        />
      </mesh>

      {/* Enclosed Campus Turf Base (X: -66..+60, Z: -56..+56) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0, 0]} receiveShadow>
        <planeGeometry args={[128, 114]} />
        <meshStandardMaterial
          color={showLandscape ? '#bdd1af' : '#e9eef4'}
          roughness={0.93}
          transparent={powerInfraView}
          opacity={powerInfraView ? 0.32 : 1}
          depthWrite={!powerInfraView}
        />
      </mesh>

      {/* Underground Utility Layer Visual Grid when Cutaway Active */}
      {powerInfraView && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, -1.05, 0]}>
          <planeGeometry args={[136, 122]} />
          <meshStandardMaterial color="#0f172a" roughness={0.95} />
        </mesh>
      )}

      {/* Perimeter Boundary Compound Walls */}
      <group visible={showLandscape}>
        <mesh position={[-3, 1.0, -56.5]} castShadow receiveShadow>
          <boxGeometry args={[128, 2.0, 0.55]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.85} />
        </mesh>
        <mesh position={[-66.5, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 2.0, 113]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.85} />
        </mesh>
        <mesh position={[60.5, 1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 2.0, 113]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.85} />
        </mesh>
        <mesh position={[-47.5, 1.0, 56]} castShadow receiveShadow>
          <boxGeometry args={[38, 2.0, 0.55]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.85} />
        </mesh>
        <mesh position={[38.5, 1.0, 56]} castShadow receiveShadow>
          <boxGeometry args={[44, 2.0, 0.55]} />
          <meshStandardMaterial color="#d6d3cd" roughness={0.85} />
        </mesh>
      </group>

      {/* Seamless Curved Roads & Pedestrian Paths */}
      {roadGeometries.map(({ spec, geo, kerbGeo }) => {
        const isRoad = spec.kind === 'road';
        return (
          <group key={spec.id}>
            {isRoad && (
              <mesh geometry={kerbGeo} position={[0, 0.015, 0]} receiveShadow>
                <meshStandardMaterial
                  color="#9aa5b1"
                  roughness={0.86}
                  transparent={powerInfraView}
                  opacity={powerInfraView ? 0.42 : 1}
                />
              </mesh>
            )}
            <mesh geometry={geo} position={[0, isRoad ? 0.032 : 0.044, 0]} receiveShadow>
              <meshStandardMaterial
                color={isRoad ? '#3b4554' : '#cbd5e1'}
                roughness={0.88}
                transparent={powerInfraView}
                opacity={powerInfraView ? 0.42 : 1}
              />
            </mesh>
          </group>
        );
      })}

      {/* Connecting Road Aprons & Walkway Links */}
      {CAMPUS_ROADS_AND_PATHS.map((seg, idx) => {
        const isRoad = seg.kind === 'road';
        return (
          <mesh
            key={`road-seg-${idx}`}
            position={[seg.x, isRoad ? 0.034 : 0.045, seg.z]}
            rotation={[0, seg.rotationY ?? 0, 0]}
            receiveShadow
          >
            <boxGeometry args={[seg.width, 0.05, seg.depth]} />
            <meshStandardMaterial
              color={isRoad ? '#3b4554' : '#cbd5e1'}
              roughness={0.88}
              transparent={powerInfraView}
              opacity={powerInfraView ? 0.42 : 1}
            />
          </mesh>
        );
      })}

      {/* Boulevard Centerline Dashed Stripes & Zebra Crossings */}
      {[42, 34, 26, 12, 0, -10].map((cz) => (
        <mesh key={`blvd-dash-${cz}`} position={[-4, 0.052, cz]}>
          <boxGeometry args={[0.18, 0.015, 3.2]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
      {[-1.5, -0.5, 0.5, 1.5].map((off) => (
        <React.Fragment key={`cross-${off}`}>
          {/* South Gate Pedestrian Zebra Crossing */}
          <mesh position={[-4 + off, 0.054, 50.5]}>
            <boxGeometry args={[0.38, 0.015, 2.0]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          {/* BS Narayan <-> CV Raman Intermediate Crosswalk */}
          <mesh position={[22.5 + off, 0.054, 3.5]}>
            <boxGeometry args={[0.35, 0.015, 1.8]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </React.Fragment>
      ))}

      {/* Campus Facilities & Activity Zones */}
      {CAMPUS_ZONES.map((zone) => {
        if (zone.kind === 'playground') {
          // PHASE 3: Clean Square Cricket Ground (#4) with boundary circle, clay pitch, creases, wickets & fence
          return (
            <group key={zone.id} position={[zone.x, 0.02, zone.z]}>
              {/* Square Perimeter Walkway Track */}
              <mesh receiveShadow>
                <boxGeometry args={[zone.width + 2.2, 0.05, zone.depth + 2.2]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.86} />
              </mesh>
              {/* Clean Level Square Cricket Turf Field */}
              <mesh position={[0, 0.04, 0]} receiveShadow>
                <boxGeometry args={[zone.width, 0.05, zone.depth]} />
                <meshStandardMaterial color="#4e8c54" roughness={0.9} />
              </mesh>
              {/* Crisp White Boundary Ring & Inner 30-yard Oval */}
              <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[zone.width * 0.42, zone.width * 0.435, 48]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[zone.width * 0.25, zone.width * 0.258, 36]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              {/* Centered Clay Cricket Pitch Strip */}
              <mesh position={[0, 0.074, 0]} receiveShadow>
                <boxGeometry args={[2.0, 0.02, 7.2]} />
                <meshStandardMaterial color="#d6b892" roughness={0.92} />
              </mesh>
              {/* White Bowling / Popping Creases */}
              {[-2.8, 2.8].map((pz) => (
                <group key={`crease-${pz}`} position={[0, 0.09, pz]}>
                  <mesh>
                    <boxGeometry args={[2.2, 0.012, 0.1]} />
                    <meshStandardMaterial color="#ffffff" />
                  </mesh>
                  {/* Wicket Stumps */}
                  <mesh position={[0, 0.22, pz < 0 ? -0.3 : 0.3]}>
                    <boxGeometry args={[0.35, 0.44, 0.06]} />
                    <meshStandardMaterial color="#f8fafc" />
                  </mesh>
                </group>
              ))}
              {/* Square Perimeter Safety Fence Rails */}
              {[
                [0, -zone.depth / 2 - 0.1, zone.width + 0.2, 0.08],
                [0, zone.depth / 2 + 0.1, zone.width + 0.2, 0.08],
                [-zone.width / 2 - 0.1, 0, 0.08, zone.depth + 0.2],
                [zone.width / 2 + 0.1, 0, 0.08, zone.depth + 0.2],
              ].map(([fx, fz, fw, fd], fIdx) => (
                <mesh key={`cf-${fIdx}`} position={[fx, 0.55, fz]}>
                  <boxGeometry args={[fw, 0.8, fd]} />
                  <meshStandardMaterial color="#94a3b8" wireframe />
                </mesh>
              ))}
            </group>
          );
        }

        if (zone.kind === 'car_parking') {
          // PHASE 4: Symmetrical Orthogonal Rectangular Car Parking (#1) with 2 Parallel Rows & Internal Aisle
          return (
            <group key={zone.id} position={[zone.x, 0.03, zone.z]}>
              {/* Outer Curb Perimeter */}
              <mesh receiveShadow>
                <boxGeometry args={[zone.width + 0.8, 0.05, zone.depth + 0.8]} />
                <meshStandardMaterial color="#9aa5b1" roughness={0.86} />
              </mesh>
              {/* Level Rectangular Asphalt Pad */}
              <mesh position={[0, 0.03, 0]} receiveShadow>
                <boxGeometry args={[zone.width, 0.06, zone.depth]} />
                <meshStandardMaterial color="#3e4856" roughness={0.89} />
              </mesh>
              {/* Landscaped Side Buffer Strips inside Border */}
              {[-zone.width / 2 + 1.0, zone.width / 2 - 1.0].map((lx) => (
                <mesh key={`pbuf-${lx}`} position={[lx, 0.07, 0]} receiveShadow>
                  <boxGeometry args={[1.1, 0.04, zone.depth - 2.0]} />
                  <meshStandardMaterial color="#4e8c54" roughness={0.9} />
                </mesh>
              ))}
              {/* Central Internal Aisle Lane Divider Line */}
              <mesh position={[0, 0.066, 0]}>
                <boxGeometry args={[zone.width - 5.2, 0.015, 0.14]} />
                <meshStandardMaterial color="#fef08a" />
              </mesh>
              {/* 8 Equal Parallel Parking Bay Divider Lines (North & South Rows Facing Central Aisle) */}
              {[-11.8, -8.8, -5.8, -2.8, 0.2, 3.2, 6.2, 9.2, 12.2].map((sx) => (
                <React.Fragment key={`stall-${sx}`}>
                  <mesh position={[sx, 0.066, -6.8]}>
                    <boxGeometry args={[0.14, 0.015, 5.2]} />
                    <meshStandardMaterial color="#f8fafc" />
                  </mesh>
                  <mesh position={[sx, 0.066, 6.8]}>
                    <boxGeometry args={[0.14, 0.015, 5.2]} />
                    <meshStandardMaterial color="#f8fafc" />
                  </mesh>
                </React.Fragment>
              ))}
            </group>
          );
        }

        if (zone.kind === 'bike_parking') {
          return (
            <group key={zone.id} position={[zone.x, 0.03, zone.z]}>
              <mesh receiveShadow>
                <boxGeometry args={[zone.width, 0.07, zone.depth]} />
                <meshStandardMaterial color="#3f4a59" roughness={0.88} />
              </mesh>
              {[-9, -6, -3, 0, 3, 6, 9].map((bz) => (
                <mesh key={`bk-${bz}`} position={[0, 0.042, bz]}>
                  <boxGeometry args={[zone.width - 0.8, 0.015, 0.12]} />
                  <meshStandardMaterial color="#e2e8f0" />
                </mesh>
              ))}
            </group>
          );
        }

        if (zone.kind === 'vb_bb_court') {
          return (
            <group key={zone.id} position={[zone.x, 0.03, zone.z]}>
              {/* Concrete Apron & Fence Border */}
              <mesh receiveShadow>
                <boxGeometry args={[zone.width + 1.4, 0.07, zone.depth + 1.4]} />
                <meshStandardMaterial color="#64748b" roughness={0.88} />
              </mesh>

              {/* North Half: Basketball Court */}
              <group position={[0, 0.05, -5.0]}>
                <mesh receiveShadow>
                  <boxGeometry args={[zone.width - 1.2, 0.03, 9.0]} />
                  <meshStandardMaterial color="#2563eb" roughness={0.82} />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <boxGeometry args={[zone.width - 2.0, 0.01, 0.14]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[1.4, 1.56, 24]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
                {[-4.2, 4.2].map((hz) => (
                  <group key={hz} position={[0, 1.7, hz]}>
                    <mesh castShadow>
                      <cylinderGeometry args={[0.08, 0.1, 3.4, 8]} />
                      <meshStandardMaterial color="#e2e8f0" metalness={0.5} />
                    </mesh>
                    <mesh position={[0, 1.25, hz < 0 ? 0.45 : -0.45]}>
                      <boxGeometry args={[1.6, 1.0, 0.1]} />
                      <meshStandardMaterial color="#ffffff" roughness={0.35} />
                    </mesh>
                  </group>
                ))}
              </group>

              {/* South Half: Volleyball Court */}
              <group position={[0, 0.05, 5.0]}>
                <mesh receiveShadow>
                  <boxGeometry args={[zone.width - 1.2, 0.03, 9.0]} />
                  <meshStandardMaterial color="#dc4c3e" roughness={0.84} />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <boxGeometry args={[zone.width - 2.2, 0.01, 0.14]} />
                  <meshStandardMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 1.45, 0]}>
                  <boxGeometry args={[zone.width - 2.4, 0.72, 0.06]} />
                  <meshStandardMaterial color="#f8fafc" transparent opacity={0.75} />
                </mesh>
                {[-zone.width * 0.4, zone.width * 0.4].map((vx) => (
                  <mesh key={vx} position={[vx, 1.1, 0]} castShadow>
                    <cylinderGeometry args={[0.07, 0.08, 2.2, 8]} />
                    <meshStandardMaterial color="#334155" metalness={0.6} />
                  </mesh>
                ))}
              </group>
            </group>
          );
        }

        if (zone.kind === 'main_gate') {
          return (
            <group key={zone.id} position={[zone.x, 0.05, zone.z]}>
              {[-13.5, 13.5].map((gx) => (
                <group key={gx} position={[gx, 0, 0]}>
                  {[-7.2, 7.2].map((px) => (
                    <mesh key={px} position={[px, 2.2, 0]} castShadow receiveShadow>
                      <boxGeometry args={[1.8, 4.4, 1.8]} />
                      <meshStandardMaterial color="#e8e4dc" roughness={0.75} />
                    </mesh>
                  ))}
                  <mesh position={[0, 4.35, 0]} castShadow>
                    <boxGeometry args={[16.8, 1.35, 1.7]} />
                    <meshStandardMaterial color="#f5f2ea" roughness={0.68} />
                  </mesh>
                  <mesh position={[0, 4.5, 0.9]}>
                    <boxGeometry args={[14.2, 0.55, 0.08]} />
                    <meshStandardMaterial color="#0B1E36" roughness={0.5} />
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[4.4, 0.9, 3.2]} />
                <meshStandardMaterial color="#d6d3cd" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.95, 0]}>
                <boxGeometry args={[3.6, 0.2, 2.5]} />
                <meshStandardMaterial color="#2d6a4f" roughness={0.9} />
              </mesh>
              <mesh position={[23.5, 1.4, -2.8]} castShadow>
                <boxGeometry args={[3.0, 2.8, 2.8]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.7} />
              </mesh>
              <mesh position={[23.5, 2.95, -2.8]} castShadow>
                <boxGeometry args={[3.4, 0.35, 3.2]} />
                <meshStandardMaterial color="#0B1E36" roughness={0.5} />
              </mesh>
            </group>
          );
        }

        // Central Landscaped Park Quad + Forecourt Circle
        return (
          <group key={zone.id} position={[zone.x, 0.025, zone.z]} visible={showLandscape}>
            <mesh receiveShadow>
              <boxGeometry args={[zone.width, 0.05, zone.depth]} />
              <meshStandardMaterial
                color="#7aa874"
                roughness={0.94}
                transparent={powerInfraView}
                opacity={powerInfraView ? 0.34 : 1}
              />
            </mesh>
            <mesh position={[5.5, 0.14, -16.5]} castShadow receiveShadow>
              <cylinderGeometry args={[3.0, 3.3, 0.25, 24]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
            </mesh>
            <mesh position={[5.5, 0.28, -16.5]}>
              <cylinderGeometry args={[2.4, 2.4, 0.1, 24]} />
              <meshStandardMaterial color="#2d6a4f" roughness={0.9} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};
