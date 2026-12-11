import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { CAMPUS_BUILDINGS_LAYOUT, CAMPUS_LANDMARKS } from '../../data/campusLayout';
import { BUILDING_FEEDERS, CAMPUS_POWERHOUSE_SPEC } from '../../data/electricalNetwork';
import { useTheme } from '../../store/ThemeContext';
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
  const { isDark } = useTheme();
  const toSvgX = (x: number) => ((x + 68) / 132) * 780 + 30;
  const toSvgY = (z: number) => ((z + 58) / 118) * 480 + 25;
  const phX = toSvgX(CAMPUS_POWERHOUSE_SPEC.x);
  const phY = toSvgY(CAMPUS_POWERHOUSE_SPEC.z);

  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#F5F7F8] dark:bg-[#0b1220] p-4">
      <div className="mb-2 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" />
        <span>
          {reason ||
            'WebGL 3D rendering unavailable in this browser context. Displaying interactive 2D official-map campus & electrical schematic fallback.'}
        </span>
      </div>

      <svg
        viewBox="0 0 840 540"
        className={`w-full flex-1 rounded-md border border-[#E4E9ED] ${
          isDark ? 'bg-[#101c1a]' : 'bg-[#dbe7d5]'
        }`}
        role="img"
        aria-label="Interactive 2D Campus & Feeder Schematic Fallback"
      >
        {/* #4 Square Cricket Ground (Upper-Right NE) */}
        <g>
          <rect
            x={toSvgX(37) - 62}
            y={toSvgY(-31) - 46}
            width="124"
            height="92"
            rx="3"
            fill="#4e8c54"
            stroke="#cbd5e1"
            strokeWidth="2"
          />
          <circle cx={toSvgX(37)} cy={toSvgY(-31)} r="34" fill="none" stroke="#f8fafc" strokeWidth="1.2" />
          <rect x={toSvgX(37) - 5} y={toSvgY(-31) - 16} width="10" height="32" fill="#d6b892" />
          <text x={toSvgX(37)} y={toSvgY(-31) + 28} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">
            4 · Cricket Ground
          </text>
        </g>

        {/* #1 Symmetrical Rectangular Car Parking (Lower-Right SE) */}
        <g>
          <rect
            x={toSvgX(29) - 82}
            y={toSvgY(34) - 44}
            width="164"
            height="88"
            rx="3"
            fill="#3e4856"
            stroke="#cbd5e1"
            strokeWidth="1.5"
          />
          <line
            x1={toSvgX(29) - 70}
            y1={toSvgY(34)}
            x2={toSvgX(29) + 70}
            y2={toSvgY(34)}
            stroke="#fef08a"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          <text x={toSvgX(29)} y={toSvgY(34) + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#f8fafc">
            1 · Car Parking
          </text>
        </g>

        {/* #10 Volleyball & Basketball Court (Lower-Left) */}
        <g>
          <rect x={toSvgX(-36.5) - 42} y={toSvgY(12.5) - 20} width="84" height="40" rx="2" fill="#2563eb" />
          <rect x={toSvgX(-36.5) - 42} y={toSvgY(22.5) - 20} width="84" height="40" rx="2" fill="#dc4c3e" />
          <text x={toSvgX(-36.5)} y={toSvgY(17.5) + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">
            10 · VB &amp; BB Court
          </text>
        </g>

        {/* #12 Bike Parking Strip */}
        <rect x={toSvgX(-22.5) - 14} y={toSvgY(20) - 46} width="28" height="92" rx="3" fill="#334155" />
        <text x={toSvgX(-22.5)} y={toSvgY(20)} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#f8fafc">
          12 · Bike
        </text>

        {/* Main Entrance Twin-Arch Gate */}
        <rect x={toSvgX(-4) - 125} y={toSvgY(54) - 10} width="250" height="18" rx="3" fill="#0B1E36" />
        <text x={toSvgX(-4)} y={toSvgY(54) + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f8fafc">
          BMSIT&amp;M MAIN ENTRANCE GATE
        </text>

        {/* Non-Metered Landmarks (#5 Boys' Hostel, #11 Kaapi Kuteera) */}
        {CAMPUS_LANDMARKS.map((lm) => {
          const cx = toSvgX(lm.x);
          const cy = toSvgY(lm.z);
          return (
            <g key={lm.landmarkId}>
              <rect
                x={cx - 46}
                y={cy - 15}
                width="92"
                height="30"
                rx={lm.footprintKind === 'octagonal_pavilion' ? 15 : 4}
                fill={isDark ? '#1e293b' : '#f1f5f9'}
                stroke="#64748b"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fontSize="9"
                fontWeight="600"
                fill={isDark ? '#e2e8f0' : '#334155'}
              >
                {lm.mapNumber} · {lm.name}
              </text>
            </g>
          );
        })}

        {/* Conceptual 5 Underground Feeder Routes from Relocated Powerhouse */}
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
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
          );
        })}

        {/* Powerhouse Node Behind BMSSA Block-2 & Near Basketball Court */}
        <g onClick={() => onSelectPowerhouse?.()} className="cursor-pointer">
          <rect
            x={phX - 42}
            y={phY - 22}
            width="84"
            height="44"
            rx="6"
            fill="#0B1E36"
            stroke="#06b6d4"
            strokeWidth="2.5"
          />
          <text x={phX} y={phY - 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#5eead4">
            POWERHOUSE
          </text>
          <text x={phX} y={phY + 11} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="#e2e8f0">
            {powerhouseTelemetry ? `${powerhouseTelemetry.totalCampusDemandKw} kW SIM` : '5 Feeders'}
          </text>
        </g>

        {/* Five Monitored Campus Structures */}
        {CAMPUS_BUILDINGS_LAYOUT.map((spec) => {
          const tel = telemetryMap.get(spec.buildingId);
          const cx = toSvgX(spec.x);
          const cy = toSvgY(spec.z);
          const isVerticalCurve = Math.abs(Math.sin(spec.rotationY)) > 0.5;
          const w = isVerticalCurve ? 66 : Math.max(88, spec.width * 4.5);
          const h = isVerticalCurve ? 102 : Math.max(40, spec.depth * 3.5);
          const isSel = selectedBuildingId === spec.buildingId;
          const color = tel?.statusColorHex ?? '#0d9488';

          const isBmssaCurve = spec.footprintType === 'curved_unified_bmssa';
          const fillVal = isDark
            ? isSel
              ? '#133134'
              : '#131c2e'
            : isSel
              ? '#f0fdfa'
              : '#ffffff';

          return (
            <g
              key={spec.buildingId}
              onClick={() => onSelectBuilding(spec.buildingId)}
              className="cursor-pointer"
            >
              {isBmssaCurve ? (
                // Inward-facing crescent SVG path (concave side facing East toward campus center)
                <path
                  d={`M ${cx - 8},${cy - h / 2} Q ${cx - 32},${cy} ${cx - 8},${cy + h / 2} L ${cx + 22},${cy + h / 2} Q ${cx + 2},${cy} ${cx + 22},${cy - h / 2} Z`}
                  fill={fillVal}
                  stroke={color}
                  strokeWidth={isSel ? 3 : 2}
                />
              ) : (
                <rect
                  x={cx - w / 2}
                  y={cy - h / 2}
                  width={w}
                  height={h}
                  rx={spec.footprintType.includes('curved') ? 16 : 5}
                  fill={fillVal}
                  stroke={color}
                  strokeWidth={isSel ? 3 : 2}
                />
              )}
              <text
                x={cx}
                y={cy - 3}
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill={isDark ? '#f1f5f9' : '#17263D'}
              >
                {spec.shortLabel}
              </text>
              <text
                x={cx}
                y={cy + 10}
                textAnchor="middle"
                fontSize="8.5"
                fontFamily="monospace"
                fill={isDark ? '#94a3b8' : '#475569'}
              >
                {tel ? `${tel.currentDemandKw} kW · ${tel.openAnomalies.length} alerts` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
