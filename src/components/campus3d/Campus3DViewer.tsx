import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Compass } from 'lucide-react';
import {
  CAMPUS_BUILDINGS_LAYOUT,
  CAMPUS_CAMERA_PRESETS,
  CAMPUS_LANDMARKS,
  DEFAULT_CAMERA_POSITION,
  DEFAULT_CAMERA_TARGET,
  POWERHOUSE_CAMERA_POSITION,
  POWERHOUSE_CAMERA_TARGET,
  TOP_DOWN_CAMERA_POSITION,
  TOP_DOWN_CAMERA_TARGET,
  type CameraPresetSpec,
} from '../../data/campusLayout';
import { BUILDING_FEEDERS } from '../../data/electricalNetwork';
import { useWattWise } from '../../store/WattWiseContext';
import { DataStatusBadge } from '../common/StatusBadge';
import {
  buildBuildingTelemetryMap,
  buildPowerhouseTelemetry,
  type CampusLayersState,
  type CampusVisualMode,
} from './campusStatusUtils';
import { CampusScene, type CameraTransitionGoal } from './CampusScene';
import { CampusHoverPanel } from './CampusHoverPanel';
import { CampusBuildingDetails } from './CampusBuildingDetails';
import { CampusLandmarkPanel } from './CampusLandmarkPanel';
import { CampusPowerhousePanel } from './CampusPowerhousePanel';
import { CampusMeterPanel } from './CampusMeterPanel';
import { CampusLayers } from './CampusLayers';
import { CampusCameraControls } from './CampusCameraControls';
import { CampusFallback2D } from './CampusFallback2D';
import {
  createSceneOverlayRegistry,
  SceneHtmlRegistryContext,
  SceneOverlayLayer,
} from './SceneHtml';

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; onError?: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; onError?: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const POWER_FLOW_DEMO_STEPS = [
  '1. Entire Campus Aerial Overview',
  '2. Focus on WattWise Campus Powerhouse',
  '3. Transformer Yard & Main Distribution Bus',
  '4. Trace Underground Academic Block Feeder (FEEDER-ACA)',
  '5. Highlight Building Meter Cabinet (MTR-ACA-MAIN)',
  '6. Enter Academic Block Monitoring View',
  '7. Highlight Active Academic Block Anomaly',
  '8. Return to Entire Campus Topology',
];

interface Campus3DViewerProps {
  heightClass?: string;
  selectedBuildingId?: string | null;
  onSelectBuildingExternal?: (buildingId: string | null) => void;
}

export const Campus3DViewer: React.FC<Campus3DViewerProps> = ({
  heightClass = 'h-[380px] sm:h-[460px] lg:h-[540px] xl:h-[580px]',
  selectedBuildingId: controlledSelectedId,
  onSelectBuildingExternal,
}) => {
  const { buildings, circuits, readings, anomalies, meters, gateways } = useWattWise();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRegistry = useMemo(() => createSceneOverlayRegistry(), []);
  const [webglSupported] = useState(() => checkWebGLSupport());
  const [webglError, setWebglError] = useState(false);
  const show3dHud = webglSupported && !webglError;
  const [hoveredBuildingId, setHoveredBuildingId] = useState<string | null>(null);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [hoveredLandmarkId, setHoveredLandmarkId] = useState<string | null>(null);
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string | null>(null);
  const [buildingPanelClosed, setBuildingPanelClosed] = useState(false);

  const [hoveredMeterId, setHoveredMeterId] = useState<string | null>(null);
  const [selectedMeterId, setSelectedMeterId] = useState<string | null>(null);
  const [hoveredPowerhouse, setHoveredPowerhouse] = useState(false);
  const [selectedPowerhouse, setSelectedPowerhouse] = useState(false);
  const [highlightedFeederId, setHighlightedFeederId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selectedBuildingId =
    controlledSelectedId !== undefined ? controlledSelectedId : internalSelectedId;

  const [activeMode, setActiveMode] = useState<CampusVisualMode>('power_flow');
  const [layers, setLayers] = useState<CampusLayersState>({
    labels: true,
    anomalies: true,
    energyIntensity: false,
    gatewayConnectivity: false,
    landscape: true,
    powerInfrastructure: true,
    powerFlow: true,
  });

  const [cameraGoal, setCameraGoal] = useState<CameraTransitionGoal | null>(null);
  const [tourActive, setTourActive] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [powerDemoActive, setPowerDemoActive] = useState(false);
  const [powerDemoIndex, setPowerDemoIndex] = useState(0);

  const telemetryMap = useMemo(
    () =>
      buildBuildingTelemetryMap({
        buildings,
        circuits,
        readings,
        anomalies,
        meters,
        gateways,
      }),
    [buildings, circuits, readings, anomalies, meters, gateways]
  );

  const powerhouseTelemetry = useMemo(
    () =>
      buildPowerhouseTelemetry({
        telemetryMap,
        buildings,
        circuits,
        readings,
        meters,
        gateways,
      }),
    [telemetryMap, buildings, circuits, readings, meters, gateways]
  );

  const focusBuildingCamera = useCallback((buildingId: string) => {
    const spec = CAMPUS_BUILDINGS_LAYOUT.find((b) => b.buildingId === buildingId);
    if (!spec) return;
    setCameraGoal({
      position: [
        spec.x + spec.cameraOffset[0],
        spec.cameraOffset[1],
        spec.z + spec.cameraOffset[2],
      ],
      target: [spec.x, spec.height * 0.35, spec.z],
      nonce: Date.now(),
    });
  }, []);

  const focusPowerhouseCamera = useCallback(() => {
    setCameraGoal({
      position: POWERHOUSE_CAMERA_POSITION,
      target: POWERHOUSE_CAMERA_TARGET,
      nonce: Date.now(),
    });
  }, []);

  const focusMeterCamera = useCallback((meterId: string) => {
    const feeder = BUILDING_FEEDERS.find((f) => f.buildingMeterId === meterId);
    if (!feeder) return;
    const [mx, , mz] = feeder.cabinetPosition;
    setCameraGoal({
      position: [mx + 10, 8, mz + 10],
      target: [mx, 1.2, mz],
      nonce: Date.now(),
    });
  }, []);

  const handleSelectBuilding = useCallback(
    (buildingId: string | null) => {
      setSelectedMeterId(null);
      setSelectedPowerhouse(false);
      setSelectedLandmarkId(null);
      setBuildingPanelClosed(buildingId === null);
      if (controlledSelectedId === undefined) {
        setInternalSelectedId(buildingId);
      }
      onSelectBuildingExternal?.(buildingId);
      if (buildingId) {
        const matchFeeder = BUILDING_FEEDERS.find((f) => f.destinationBuildingId === buildingId);
        setHighlightedFeederId(matchFeeder?.feederId ?? null);
        focusBuildingCamera(buildingId);
      } else {
        setHighlightedFeederId(null);
      }
    },
    [controlledSelectedId, onSelectBuildingExternal, focusBuildingCamera]
  );

  // Sync panel open if parent prop explicitly changes building selection
  useEffect(() => {
    if (controlledSelectedId) {
      setBuildingPanelClosed(false);
      setSelectedLandmarkId(null);
    }
  }, [controlledSelectedId]);

  const handleSelectLandmark = useCallback(
    (landmarkId: string) => {
      const lm = CAMPUS_LANDMARKS.find((l) => l.landmarkId === landmarkId);
      if (!lm) return;
      setSelectedMeterId(null);
      setSelectedPowerhouse(false);
      if (controlledSelectedId === undefined) setInternalSelectedId(null);
      onSelectBuildingExternal?.(null);
      setHighlightedFeederId(null);
      setSelectedLandmarkId(landmarkId);
      setCameraGoal({
        position: [lm.x + 14, 22, lm.z + 20],
        target: [lm.x, 2, lm.z],
        nonce: Date.now(),
      });
    },
    [controlledSelectedId, onSelectBuildingExternal]
  );

  const handleSelectPowerhouse = useCallback(() => {
    setSelectedMeterId(null);
    setSelectedLandmarkId(null);
    if (controlledSelectedId === undefined) setInternalSelectedId(null);
    onSelectBuildingExternal?.(null);
    setSelectedPowerhouse(true);
    focusPowerhouseCamera();
  }, [controlledSelectedId, onSelectBuildingExternal, focusPowerhouseCamera]);

  const handleSelectMeter = useCallback(
    (meterId: string) => {
      setSelectedPowerhouse(false);
      setSelectedLandmarkId(null);
      if (controlledSelectedId === undefined) setInternalSelectedId(null);
      onSelectBuildingExternal?.(null);
      setSelectedMeterId(meterId);
      const feeder = BUILDING_FEEDERS.find((f) => f.buildingMeterId === meterId);
      setHighlightedFeederId(feeder?.feederId ?? null);
      focusMeterCamera(meterId);
    },
    [controlledSelectedId, onSelectBuildingExternal, focusMeterCamera]
  );

  const handleSelectMode = useCallback((mode: CampusVisualMode) => {
    setActiveMode(mode);
    switch (mode) {
      case 'normal':
        setLayers({
          labels: true,
          anomalies: false,
          energyIntensity: false,
          gatewayConnectivity: false,
          landscape: true,
          powerInfrastructure: false,
          powerFlow: false,
        });
        break;
      case 'power_infrastructure':
        setLayers({
          labels: true,
          anomalies: true,
          energyIntensity: false,
          gatewayConnectivity: true,
          landscape: true,
          powerInfrastructure: true,
          powerFlow: false,
        });
        break;
      case 'power_flow':
        setLayers({
          labels: true,
          anomalies: true,
          energyIntensity: false,
          gatewayConnectivity: false,
          landscape: true,
          powerInfrastructure: true,
          powerFlow: true,
        });
        break;
      case 'energy_intensity':
        setLayers({
          labels: true,
          anomalies: false,
          energyIntensity: true,
          gatewayConnectivity: false,
          landscape: true,
          powerInfrastructure: false,
          powerFlow: false,
        });
        break;
      case 'anomalies':
        setLayers({
          labels: true,
          anomalies: true,
          energyIntensity: false,
          gatewayConnectivity: false,
          landscape: true,
          powerInfrastructure: true,
          powerFlow: true,
        });
        break;
      case 'meters_gateways':
        setLayers({
          labels: true,
          anomalies: false,
          energyIntensity: false,
          gatewayConnectivity: true,
          landscape: true,
          powerInfrastructure: true,
          powerFlow: false,
        });
        break;
    }
  }, []);

  // 5-Building Guided Campus Tour
  useEffect(() => {
    if (!tourActive) return;
    const spec = CAMPUS_BUILDINGS_LAYOUT[tourIndex];
    if (spec) handleSelectBuilding(spec.buildingId);
    const timer = window.setInterval(() => {
      setTourIndex((prev) => (prev + 1) % CAMPUS_BUILDINGS_LAYOUT.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tourActive, tourIndex, handleSelectBuilding]);

  // 8-Step Power-Flow Guided Sequence
  useEffect(() => {
    if (!powerDemoActive) return;
    setLayers((prev) => ({
      ...prev,
      powerInfrastructure: true,
      powerFlow: true,
      anomalies: true,
      gatewayConnectivity: true,
    }));
    switch (powerDemoIndex) {
      case 0:
      case 7:
        setSelectedMeterId(null);
        setSelectedPowerhouse(false);
        setHighlightedFeederId(null);
        setCameraGoal({
          position: DEFAULT_CAMERA_POSITION,
          target: DEFAULT_CAMERA_TARGET,
          nonce: Date.now(),
        });
        break;
      case 1:
        handleSelectPowerhouse();
        break;
      case 2:
        setSelectedPowerhouse(true);
        setCameraGoal({
          position: [46, 14, 28],
          target: [52, 2.0, 18],
          nonce: Date.now(),
        });
        break;
      case 3:
        setSelectedPowerhouse(false);
        setHighlightedFeederId('FEEDER-ACA');
        setCameraGoal({
          position: [12, 34, 8],
          target: [2, 0, -14],
          nonce: Date.now(),
        });
        break;
      case 4:
        handleSelectMeter('MTR-ACA-MAIN');
        break;
      case 5:
      case 6:
        handleSelectBuilding('BLD-ACA');
        break;
    }

    const timer = window.setInterval(() => {
      setPowerDemoIndex((prev) => (prev + 1) % POWER_FLOW_DEMO_STEPS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [
    powerDemoActive,
    powerDemoIndex,
    handleSelectBuilding,
    handleSelectMeter,
    handleSelectPowerhouse,
  ]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) await containerRef.current.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleResetView = () => {
    setTourActive(false);
    setPowerDemoActive(false);
    setCameraGoal({
      position: DEFAULT_CAMERA_POSITION,
      target: DEFAULT_CAMERA_TARGET,
      nonce: Date.now(),
    });
  };

  const handleTopDownView = () => {
    setTourActive(false);
    setPowerDemoActive(false);
    setCameraGoal({
      position: TOP_DOWN_CAMERA_POSITION,
      target: TOP_DOWN_CAMERA_TARGET,
      nonce: Date.now(),
    });
  };

  const handleSelectCameraPreset = (presetId: CameraPresetSpec['id']) => {
    setTourActive(false);
    setPowerDemoActive(false);
    const preset = CAMPUS_CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCameraGoal({
      position: preset.position,
      target: preset.target,
      nonce: Date.now(),
    });
  };

  const handleZoom = (factor: number) => {
    setCameraGoal({
      position: DEFAULT_CAMERA_POSITION,
      target: DEFAULT_CAMERA_TARGET,
      zoomFactor: factor,
      nonce: Date.now(),
    });
  };

  const hoveredTelemetry = hoveredBuildingId
    ? telemetryMap.get(hoveredBuildingId) ?? null
    : null;
  const selectedTelemetry = selectedBuildingId
    ? telemetryMap.get(selectedBuildingId) ?? null
    : null;
  const hoveredLandmarkSpec = hoveredLandmarkId
    ? CAMPUS_LANDMARKS.find((l) => l.landmarkId === hoveredLandmarkId) ?? null
    : null;
  const selectedLandmarkSpec = selectedLandmarkId
    ? CAMPUS_LANDMARKS.find((l) => l.landmarkId === selectedLandmarkId) ?? null
    : null;
  const hoveredMeterTelemetry = hoveredMeterId
    ? powerhouseTelemetry.feeders.find((f) => f.spec.buildingMeterId === hoveredMeterId) ?? null
    : null;
  const selectedMeterTelemetry = selectedMeterId
    ? powerhouseTelemetry.feeders.find((f) => f.spec.buildingMeterId === selectedMeterId) ?? null
    : null;

  const fallbackNode = (
    <CampusFallback2D
      telemetryMap={telemetryMap}
      powerhouseTelemetry={powerhouseTelemetry}
      selectedBuildingId={selectedBuildingId}
      onSelectBuilding={(id) => handleSelectBuilding(id)}
      onSelectPowerhouse={handleSelectPowerhouse}
    />
  );

  return (
    <div
      ref={containerRef}
      className={`flex flex-col gap-4 lg:flex-row ${
        isFullscreen ? 'h-screen bg-[var(--ww-bg)] p-4' : ''
      }`}
    >
      {/* 3D Canvas Viewport */}
      <div
        className={`relative flex-1 overflow-hidden rounded-xl border border-[#E4E9ED] bg-[#e8eff7] dark:bg-[#0f172a] ${
          isFullscreen ? 'h-full' : heightClass
        }`}
      >
        {/* Clean Minimal Top HUD (3D mode only; 2D fallback renders its own header) */}
        {show3dHud && (
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-[#E4E9ED] dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 px-2.5 py-1 text-xs shadow-sm backdrop-blur">
            <DataStatusBadge status="SIMULATED" labelSuffix="3D DIGITAL TWIN" />
            <span className="hidden items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 sm:inline-flex">
              <Compass className="h-3.5 w-3.5 text-[#087F78] dark:text-teal-400" /> North ↑
            </span>
          </div>

          <div className="pointer-events-auto max-w-full">
            <CampusCameraControls
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={(id) => {
                setTourActive(false);
                setPowerDemoActive(false);
                handleSelectBuilding(id);
              }}
              onSelectCameraPreset={handleSelectCameraPreset}
              onFocusPowerhouse={() => {
                setTourActive(false);
                setPowerDemoActive(false);
                handleSelectPowerhouse();
              }}
              onResetView={handleResetView}
              onTopDownView={handleTopDownView}
              onFocusSelected={() => {
                if (selectedBuildingId) focusBuildingCamera(selectedBuildingId);
                else if (selectedPowerhouse) focusPowerhouseCamera();
                else if (selectedMeterId) focusMeterCamera(selectedMeterId);
              }}
              onZoom={handleZoom}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              tourActive={tourActive}
              tourIndex={tourIndex}
              onToggleTour={() => {
                setPowerDemoActive(false);
                if (tourActive) setTourActive(false);
                else {
                  setTourIndex(0);
                  setTourActive(true);
                }
              }}
              powerDemoActive={powerDemoActive}
              powerDemoIndex={powerDemoIndex}
              onTogglePowerDemo={() => {
                setTourActive(false);
                if (powerDemoActive) setPowerDemoActive(false);
                else {
                  setPowerDemoIndex(0);
                  setPowerDemoActive(true);
                }
              }}
            />
          </div>
        </div>
        )}

        {/* Guided Campus or Power-Flow Active Banner */}
        {show3dHud && (tourActive || powerDemoActive) && (
          <div className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2 sm:top-16 max-w-[calc(100%-1.5rem)] truncate rounded-full border border-cyan-400 bg-[#0B1E36]/95 px-4 py-1.5 text-xs font-semibold text-white shadow-lg">
            {powerDemoActive ? (
              <>
                Power-Flow Demo ({powerDemoIndex + 1}/8):{' '}
                <span className="text-cyan-300">{POWER_FLOW_DEMO_STEPS[powerDemoIndex]}</span>
              </>
            ) : (
              <>
                Guided 3D Tour ({tourIndex + 1}/5):{' '}
                <span className="text-teal-300">
                  {CAMPUS_BUILDINGS_LAYOUT[tourIndex]?.buildingName}
                </span>
              </>
            )}
          </div>
        )}

        {/* Bottom Visualization Modes, Layer Toggles & Legend */}
        {show3dHud && (
          <div className="absolute bottom-3 left-3 right-3 z-20 sm:right-auto sm:max-w-[calc(100%-1.5rem)]">
            <CampusLayers
              layers={layers}
              activeMode={activeMode}
              onSelectMode={handleSelectMode}
              onToggle={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
            />
          </div>
        )}

        {/* Transient Hover Info Card (Building, Landmark, Meter, or Powerhouse) */}
        {((hoveredTelemetry && hoveredTelemetry.building.id !== selectedBuildingId) ||
          (hoveredLandmarkSpec && hoveredLandmarkSpec.landmarkId !== selectedLandmarkId) ||
          (hoveredMeterTelemetry && hoveredMeterId !== selectedMeterId) ||
          (hoveredPowerhouse && !selectedPowerhouse)) && (
          <div className="pointer-events-none absolute right-3 bottom-28 z-30 hidden sm:block">
            <CampusHoverPanel
              telemetry={hoveredTelemetry}
              hoveredLandmark={hoveredLandmarkSpec}
              hoveredMeter={hoveredMeterTelemetry}
              powerhouseTelemetry={hoveredPowerhouse ? powerhouseTelemetry : null}
            />
          </div>
        )}

        {/* 3D WebGL Scene or 2D Fallback */}
        {webglSupported ? (
          <>
            {!webglError && <SceneOverlayLayer registry={overlayRegistry} />}
            <CanvasErrorBoundary fallback={fallbackNode} onError={() => setWebglError(true)}>
              <SceneHtmlRegistryContext.Provider value={overlayRegistry}>
                <Canvas
                  shadows
                  dpr={[1, 1.5]}
                  camera={{ position: DEFAULT_CAMERA_POSITION, fov: 42, near: 0.5, far: 450 }}
                  onPointerMissed={() => {
                    setHoveredBuildingId(null);
                    setHoveredLandmarkId(null);
                    setHoveredMeterId(null);
                    setHoveredPowerhouse(false);
                  }}
                >
                  <CampusScene
                    telemetryMap={telemetryMap}
                    powerhouseTelemetry={powerhouseTelemetry}
                    layers={layers}
                    hoveredBuildingId={hoveredBuildingId}
                    selectedBuildingId={selectedBuildingId}
                    hoveredLandmarkId={hoveredLandmarkId}
                    selectedLandmarkId={selectedLandmarkId}
                    hoveredMeterId={hoveredMeterId}
                    selectedMeterId={selectedMeterId}
                    hoveredPowerhouse={hoveredPowerhouse}
                    selectedPowerhouse={selectedPowerhouse}
                    highlightedFeederId={highlightedFeederId}
                    onHoverChange={setHoveredBuildingId}
                    onSelectBuilding={(id) => {
                      setTourActive(false);
                      setPowerDemoActive(false);
                      handleSelectBuilding(id);
                    }}
                    onHoverLandmarkChange={setHoveredLandmarkId}
                    onSelectLandmark={(id) => {
                      setTourActive(false);
                      setPowerDemoActive(false);
                      handleSelectLandmark(id);
                    }}
                    onHoverMeterChange={setHoveredMeterId}
                    onSelectMeter={(id) => {
                      setTourActive(false);
                      setPowerDemoActive(false);
                      handleSelectMeter(id);
                    }}
                    onHoverPowerhouseChange={setHoveredPowerhouse}
                    onSelectPowerhouse={() => {
                      setTourActive(false);
                      setPowerDemoActive(false);
                      handleSelectPowerhouse();
                    }}
                    onSelectFeeder={(feederId, bldId) => {
                      setHighlightedFeederId(feederId);
                      handleSelectBuilding(bldId);
                    }}
                    cameraGoal={cameraGoal}
                    onClearCameraGoal={() => setCameraGoal(null)}
                  />
                </Canvas>
              </SceneHtmlRegistryContext.Provider>
            </CanvasErrorBoundary>
          </>
        ) : (
          fallbackNode
        )}
      </div>

      {/* Right-Side Docked Detail Panel: Powerhouse OR Meter OR Landmark OR Building */}
      {selectedPowerhouse ? (
        <div className={isFullscreen ? 'lg:h-full' : 'lg:h-[540px] xl:h-[580px]'}>
          <CampusPowerhousePanel
            telemetry={powerhouseTelemetry}
            highlightedFeederId={highlightedFeederId}
            onFocusPowerhouse={focusPowerhouseCamera}
            onSelectFeederRow={(feeder) => {
              setHighlightedFeederId(feeder.spec.feederId);
              focusBuildingCamera(feeder.spec.destinationBuildingId);
            }}
            onClose={() => {
              setSelectedPowerhouse(false);
              setHighlightedFeederId(null);
            }}
          />
        </div>
      ) : selectedMeterTelemetry ? (
        <div className={isFullscreen ? 'lg:h-full' : 'lg:h-[540px] xl:h-[580px]'}>
          <CampusMeterPanel
            feeder={selectedMeterTelemetry}
            onFocusMeter={() => focusMeterCamera(selectedMeterTelemetry.spec.buildingMeterId)}
            onSelectBuilding={(bldId) => handleSelectBuilding(bldId)}
            onClose={() => {
              setSelectedMeterId(null);
              setHighlightedFeederId(null);
            }}
          />
        </div>
      ) : selectedLandmarkSpec ? (
        <div className={isFullscreen ? 'lg:h-full' : 'lg:h-[540px] xl:h-[580px]'}>
          <CampusLandmarkPanel
            landmark={selectedLandmarkSpec}
            onClose={() => setSelectedLandmarkId(null)}
          />
        </div>
      ) : selectedTelemetry && !buildingPanelClosed ? (
        <div className={isFullscreen ? 'lg:h-full' : 'lg:h-[540px] xl:h-[580px]'}>
          <CampusBuildingDetails
            telemetry={selectedTelemetry}
            onFocusCamera={() => focusBuildingCamera(selectedTelemetry.building.id)}
            onClose={() => {
              setTourActive(false);
              setPowerDemoActive(false);
              handleSelectBuilding(null);
            }}
          />
        </div>
      ) : null}
    </div>
  );
};
