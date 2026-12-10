import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { CAMPUS_BUILDINGS_LAYOUT } from '../../data/campusLayout';
import { BUILDING_FEEDERS, CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';
import type { BuildingLiveTelemetry, PowerhouseLiveTelemetry } from './campusStatusUtils';

interface CampusFallback2DProps {
  telemetryMap: Map<string, BuildingLiveTelemetry>;
  powerhouseTelemetry?: PowerhouseLiveTelemetry;
  selectedBuildingId: string | null;
  onSelectBuilding: (buildingId: string) => void;
  onSelectPowerhouse?: () => void;
  reason?: string;
}

export const CampusFallback2D: React.FC<CampusFallback2DProps> = ({
  telemetryMap,
  powerhouseTelemetry,
  selectedBuildingId,
  onSelectBuilding,
  onSelectPowerhouse,
  reason,
}) => {
  const toSvgX = (x: number) => ((x + 54) / 108) * 760 + 20;
  const toSvgY = (z: number) => ((z + 42) / 84) * 420 + 20;
  const phX = toSvgX(CAMPUS_POWERHOUSE_SPEC.x);
  const phY = toSvgY(CAMPUS_POWERHOUSE_SPEC.z);

  return (
    <div className="flex h-full w-full flex-col justify-between bg-slate-100 p-4">
      <div className="mb-2 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>
          {reason ||
            'WebGL 3D rendering unavailable in this browser context. Displaying interactive 2D campus & electrical schematic fallback.'}
        </span>
      </div>

      <svg
        viewBox="0 0 800 460"
        className="w-full flex-1 rounded-md border border-slate-300 bg-[#e8f0e4]"
        role="img"
        aria-label="Interactive 2D Campus & Feeder Schematic Fallback"
      >
        <rect x="65" y="36" width="160" height="82" rx="8" fill="#4d9a5b" stroke="#b45309" strokeWidth="4" />
        <text x="145" y="81" textAnchor="middle" fontSize="11" fontWeight="600" fill="#ffffff">
          Sports Ground
        </text>

        <rect x="575" y="55" width="130" height="75" rx="4" fill="#64748b" />
        <text x="640" y="96" textAnchor="middle" fontSize="11" fontWeight="600" fill="#f8fafc">
          Parking Area
        </text>

        <rect x="560" y="190" width="105" height="62" rx="4" fill="#0f766e" />
        <text x="612" y="225" textAnchor="middle" fontSize="10" fontWeight="600" fill="#ffffff">
          Sports Court
        </text>

        {/* Conceptual 5 Underground Feeder Routes from Powerhouse */}
        {BUILDING_FEEDERS.map((f) => {
          const pts = f.waypoints.map(([x, , z]) => `${toSvgX(x)},${toSvgY(z)}`).join(' ');
          const feederTel = powerhouseTelemetry?.feeders.find(
            (ft) => ft.spec.feederId === f.feederId
          );
          return (
            <polyline
              key={f.feederId}
              points={pts}
              fill="none"
              stroke={feederTel?.flowColorHex ?? '#06b6d4'}
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
          );
        })}

        {/* Powerhouse Node */}
        <g onClick={() => onSelectPowerhouse?.()} className="cursor-pointer">
          <rect
            x={phX - 52}
            y={phY - 24}
            width="104"
            height="48"
            rx="6"
            fill="#0B1E36"
            stroke="#06b6d4"
            strokeWidth="2.5"
          />
          <text x={phX} y={phY - 3} textAnchor="middle" fontSize="10" fontWeight="700" fill="#5eead4">
            POWERHOUSE
          </text>
          <text x={phX} y={phY + 12} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#e2e8f0">
            {powerhouseTelemetry ? `${powerhouseTelemetry.totalCampusDemandKw} kW SIMULATED` : '5 Feeders'}
          </text>
        </g>

        {/* Five Buildings */}
        {CAMPUS_BUILDINGS_LAYOUT.map((spec) => {
          const tel = telemetryMap.get(spec.buildingId);
          const cx = toSvgX(spec.x);
          const cy = toSvgY(spec.z);
          const w = spec.width * 5.2;
          const h = spec.depth * 4.5;
          const isSel = selectedBuildingId === spec.buildingId;
          const color = tel?.statusColorHex ?? '#0d9488';

          return (
            <g
              key={spec.buildingId}
              onClick={() => onSelectBuilding(spec.buildingId)}
              className="cursor-pointer"
            >
              <rect
                x={cx - w / 2}
                y={cy - h / 2}
                width={w}
                height={h}
                rx={spec.footprintType.includes('curved') ? 16 : 6}
                fill={isSel ? '#f0fdfa' : '#ffffff'}
                stroke={color}
                strokeWidth={isSel ? 3 : 2}
              />
              <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
                {spec.shortLabel}
              </text>
              <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fontFamily="monospace" fill="#475569">
                {tel ? `${tel.currentDemandKw} kW · ${tel.openAnomalies.length} alerts` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
