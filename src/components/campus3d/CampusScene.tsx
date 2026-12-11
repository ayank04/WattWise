import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CAMPUS_BUILDINGS_LAYOUT,
  CAMPUS_LANDMARKS,
  CAMPUS_ZONES,
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
} from '../../data/campusLayout';
import type {
  BuildingLiveTelemetry,
  CampusLayersState,
  PowerhouseLiveTelemetry,
} from './campusStatusUtils';
import { CampusTerrain } from './CampusTerrain';
import { CampusTrees } from './CampusTrees';
import { CampusEnvironmentProps } from './CampusEnvironmentProps';
import { CampusBuilding } from './CampusBuilding';
import { CampusLandmarkBuilding } from './CampusLandmarkBuilding';
import { CampusLabels } from './CampusLabels';
import { BuildingStatusMarker } from './BuildingStatusMarker';
import { CampusPowerhouse } from './CampusPowerhouse';
import { CampusPowerNetwork } from './CampusPowerNetwork';
import { CampusMeterCabinet } from './CampusMeterCabinet';
import { SceneHtml } from './SceneHtml';
import { useTheme } from '../../store/ThemeContext';

export interface CameraTransitionGoal {
  position: [number, number, number];
  target: [number, number, number];
  zoomFactor?: number;
  nonce: number;
}

interface CampusSceneProps {
  telemetryMap: Map<string, BuildingLiveTelemetry>;
  powerhouseTelemetry: PowerhouseLiveTelemetry;
  layers: CampusLayersState;
  hoveredBuildingId: string | null;
  selectedBuildingId: string | null;
  hoveredLandmarkId: string | null;
  selectedLandmarkId: string | null;
  hoveredMeterId: string | null;
  selectedMeterId: string | null;
  hoveredPowerhouse: boolean;
  selectedPowerhouse: boolean;
  highlightedFeederId: string | null;
  onHoverChange: (buildingId: string | null) => void;
  onSelectBuilding: (buildingId: string) => void;
  onHoverLandmarkChange: (landmarkId: string | null) => void;
  onSelectLandmark: (landmarkId: string) => void;
  onHoverMeterChange: (meterId: string | null) => void;
  onSelectMeter: (meterId: string) => void;
  onHoverPowerhouseChange: (hovered: boolean) => void;
  onSelectPowerhouse: () => void;
  onSelectFeeder: (feederId: string, buildingId: string) => void;
  cameraGoal: CameraTransitionGoal | null;
  onClearCameraGoal: () => void;
}

const CameraRig: React.FC<{
  goal: CameraTransitionGoal | null;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  onComplete: () => void;
}> = ({ goal, controlsRef, onComplete }) => {
  const { camera } = useThree();
  const goalPosVec = useRef(new THREE.Vector3(...DEFAULT_CAMERA_POSITION));
  const goalTargetVec = useRef(new THREE.Vector3(...DEFAULT_CAMERA_TARGET));
  const activeNonce = useRef<number | null>(null);

  useEffect(() => {
    if (!goal || goal.nonce === activeNonce.current) return;
    activeNonce.current = goal.nonce;

    if (goal.zoomFactor && controlsRef.current) {
      const target = controlsRef.current.target;
      const offset = camera.position.clone().sub(target);
      offset.multiplyScalar(goal.zoomFactor);
      const dist = offset.length();
      if (dist < 16) offset.setLength(16);
      if (dist > 215) offset.setLength(215);
      goalPosVec.current.copy(target).add(offset);
      goalTargetVec.current.copy(target);
    } else {
      goalPosVec.current.set(...goal.position);
      goalTargetVec.current.set(...goal.target);
    }
  }, [goal, camera, controlsRef]);

  useFrame((_, delta) => {
    if (!goal || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 5.5);
    camera.position.lerp(goalPosVec.current, alpha);
    controlsRef.current.target.lerp(goalTargetVec.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(goalPosVec.current) < 0.25 &&
      controlsRef.current.target.distanceTo(goalTargetVec.current) < 0.25
    ) {
      camera.position.copy(goalPosVec.current);
      controlsRef.current.target.copy(goalTargetVec.current);
      controlsRef.current.update();
      onComplete();
    }
  });

  return null;
};

export const CampusScene: React.FC<CampusSceneProps> = ({
  telemetryMap,
  powerhouseTelemetry,
  layers,
  hoveredBuildingId,
  selectedBuildingId,
  hoveredLandmarkId,
  selectedLandmarkId,
  hoveredMeterId,
  selectedMeterId,
  hoveredPowerhouse,
  selectedPowerhouse,
  highlightedFeederId,
  onHoverChange,
  onSelectBuilding,
  onHoverLandmarkChange,
  onSelectLandmark,
  onHoverMeterChange,
  onSelectMeter,
  onHoverPowerhouseChange,
  onSelectPowerhouse,
  onSelectFeeder,
  cameraGoal,
  onClearCameraGoal,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { isDark } = useTheme();
  const skyColor = isDark ? '#0f172a' : '#e8eff7';

  const highlightedDestBuildingId = highlightedFeederId
    ? powerhouseTelemetry.feeders.find((f) => f.spec.feederId === highlightedFeederId)?.spec
        .destinationBuildingId ?? null
    : null;

  return (
    <>
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 175, 330]} />

      {/* Natural Architectural Lighting */}
      <ambientLight intensity={isDark ? 0.65 : 0.78} color="#f8fafc" />
      <hemisphereLight args={[isDark ? '#64748b' : '#e0f2fe', '#94a3b8', isDark ? 0.35 : 0.48]} />
      <directionalLight
        position={[54, 86, 52]}
        intensity={isDark ? 1.15 : 1.45}
        color="#fffbeb"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={220}
        shadow-camera-left={-85}
        shadow-camera-right={85}
        shadow-camera-top={75}
        shadow-camera-bottom={-75}
        shadow-bias={-0.0004}
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={16}
        maxDistance={215}
        maxPolarAngle={Math.PI / 2 - 0.06}
        target={DEFAULT_CAMERA_TARGET}
        onStart={() => {
          if (cameraGoal) onClearCameraGoal();
        }}
      />

      <CameraRig
        goal={cameraGoal}
        controlsRef={controlsRef}
        onComplete={onClearCameraGoal}
      />

      {/* Terrain, Asphalt Roads, Crosswalks, Security Gate & Zones */}
      <CampusTerrain
        showLandscape={layers.landscape}
        powerInfraView={layers.powerInfrastructure || layers.powerFlow}
      />

      {/* Multi-Species Instanced Landscaping + Streetlamps + Parking Vehicles */}
      <CampusTrees visible={layers.landscape} />
      <CampusEnvironmentProps visible={layers.landscape} />

      {/* Central WattWise Campus Powerhouse Substation */}
      <CampusPowerhouse
        telemetry={powerhouseTelemetry}
        showLabel={layers.labels || layers.powerInfrastructure || layers.powerFlow || selectedPowerhouse || hoveredPowerhouse}
        isHovered={hoveredPowerhouse}
        isSelected={selectedPowerhouse}
        onHoverChange={onHoverPowerhouseChange}
        onSelect={onSelectPowerhouse}
      />

      {/* Five Underground Building Feeders & Demand-Reactive Animated Flow */}
      <CampusPowerNetwork
        feeders={powerhouseTelemetry.feeders}
        showInfra={layers.powerInfrastructure}
        showPowerFlow={layers.powerFlow}
        highlightedFeederId={highlightedFeederId}
        onSelectFeeder={onSelectFeeder}
      />

      {/* Five Interactive Building Meter Pedestal Cabinets */}
      {powerhouseTelemetry.feeders.map((feeder) => (
        <CampusMeterCabinet
          key={feeder.spec.buildingMeterId}
          feeder={feeder}
          showBadge={
            layers.gatewayConnectivity ||
            hoveredMeterId === feeder.spec.buildingMeterId ||
            selectedMeterId === feeder.spec.buildingMeterId ||
            selectedBuildingId === feeder.spec.destinationBuildingId ||
            selectedPowerhouse
          }
          isHovered={hoveredMeterId === feeder.spec.buildingMeterId}
          isSelected={selectedMeterId === feeder.spec.buildingMeterId}
          onHoverChange={onHoverMeterChange}
          onSelect={onSelectMeter}
        />
      ))}

      {/* Five Architectural Campus Buildings */}
      {CAMPUS_BUILDINGS_LAYOUT.map((spec) => {
        const telemetry = telemetryMap.get(spec.buildingId);
        if (!telemetry) return null;
        return (
          <React.Fragment key={spec.buildingId}>
            <CampusBuilding
              spec={spec}
              telemetry={telemetry}
              layers={layers}
              isHovered={hoveredBuildingId === spec.buildingId}
              isSelected={selectedBuildingId === spec.buildingId}
              isHighlightedFeeder={highlightedDestBuildingId === spec.buildingId}
              onHoverChange={onHoverChange}
              onSelect={onSelectBuilding}
            />
            <BuildingStatusMarker
              spec={spec}
              telemetry={telemetry}
              layers={layers}
              onSelect={onSelectBuilding}
            />
          </React.Fragment>
        );
      })}

      {/* Official BMSIT&M Campus Landmarks (Label shown on hover/select or Normal Campus view to avoid overlap) */}
      {CAMPUS_LANDMARKS.map((lm) => (
        <CampusLandmarkBuilding
          key={lm.landmarkId}
          spec={lm}
          showLabel={
            hoveredLandmarkId === lm.landmarkId ||
            selectedLandmarkId === lm.landmarkId ||
            (layers.labels && !layers.powerFlow)
          }
          isHovered={hoveredLandmarkId === lm.landmarkId}
          isSelected={selectedLandmarkId === lm.landmarkId}
          onHoverChange={onHoverLandmarkChange}
          onSelect={onSelectLandmark}
        />
      ))}

      {/* Subtle Activity Zone Badges (Shown in clean architectural view when overlays are off) */}
      {layers.labels &&
        !layers.powerFlow &&
        !layers.gatewayConnectivity &&
        CAMPUS_ZONES.filter((z) => typeof z.mapNumber === 'number').map((zone) => (
          <SceneHtml key={`zbadge-${zone.id}`} position={[zone.x, 1.4, zone.z]} center>
            <span className="rounded border border-slate-300/80 bg-white/85 px-1.5 py-0.5 text-[9px] font-medium text-slate-700 shadow-2xs whitespace-nowrap backdrop-blur-xs">
              {zone.label}
            </span>
          </SceneHtml>
        ))}

      {/* Floating Building Labels */}
      <CampusLabels
        specs={CAMPUS_BUILDINGS_LAYOUT}
        telemetryMap={telemetryMap}
        visible={layers.labels}
        selectedBuildingId={selectedBuildingId}
        onSelect={onSelectBuilding}
      />
    </>
  );
};
