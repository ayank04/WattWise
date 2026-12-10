import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { HardDrive, Radio, ShieldAlert, Wifi } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { DataStatusBadge, HealthBadge } from '../components/common/StatusBadge';

export const HardwareGatewayPage: React.FC = () => {
  const { gateways, meters, buildings, globalBuildingId } = useWattWise();

  const visibleGateways =
    globalBuildingId === 'ALL'
      ? gateways
      : gateways.filter((g) => g.buildingId === globalBuildingId);

  const visibleMeters =
    globalBuildingId === 'ALL'
      ? meters
      : meters.filter((m) => m.buildingId === globalBuildingId);

  const gatewayHealthOption: EChartsOption = useMemo(() => {
    const sorted = visibleGateways
      .slice()
      .sort((a, b) => b.localBufferUsedPct - a.localBufferUsedPct);
    return {
      tooltip: { trigger: 'axis', valueFormatter: (v) => `${v}%` },
      legend: { data: ['Local Ring Buffer (%)', 'Packet Loss (%)'], bottom: 0 },
      grid: { left: 52, right: 16, top: 18, bottom: 42 },
      xAxis: {
        type: 'category',
        data: sorted.map((g) => g.buildingName.replace(' Block', '')),
        axisLabel: { fontSize: 11, color: '#334155' },
      },
      yAxis: {
        type: 'value',
        name: '%',
        min: 0,
        max: 100,
        axisLabel: { fontSize: 10, color: '#64748b' },
      },
      series: [
        {
          name: 'Local Ring Buffer (%)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: {
            color: (p) => {
              const g = sorted[p.dataIndex];
              if (!g) return '#087F78';
              return g.heartbeatStatus === 'Offline'
                ? '#C23B3B'
                : g.heartbeatStatus === 'Warning'
                  ? '#d97706'
                  : '#087F78';
            },
            borderRadius: [4, 4, 0, 0],
          },
          data: sorted.map((g) => g.localBufferUsedPct),
        },
        {
          name: 'Packet Loss (%)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { color: '#64748b', borderRadius: [4, 4, 0, 0] },
          data: sorted.map((g) => g.packetLossPct),
        },
      ],
    };
  }, [visibleGateways]);

  return (
    <div>
      <PageHeader
        title="Infrastructure &amp; Gateway Monitoring"
        breadcrumb={['WattWise Demo Campus', 'System', 'Infrastructure & Health']}
        description="Simulated ESP32 edge gateways, RS485 buses, Modbus RTU meter registers, and MQTT/Wi-Fi device connectivity across all five buildings."
        status="SIMULATED"
        statusSuffix="Virtual Edge Fleet"
      />

      {/* Explicit Integration Status Notice */}
      <div className="mb-6 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <strong>Physical Meter Integration Not Yet Active:</strong> All ESP32 gateways, RS485
          Modbus RTU buses, and meter registers shown below are <strong>SIMULATED</strong> models
          representing the target field architecture. WattWise does not implement real electrical
          control or breaker actuation.
        </div>
      </div>

      {/* 5 Simulated ESP32 Gateways */}
      <h2 className="ww-section-heading mb-3">
        Campus Edge Gateways (1 Simulated ESP32 per Building)
      </h2>
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleGateways.map((gw) => (
          <div
            key={gw.id}
            className="ww-card ww-card-interactive border-[#E4E9ED] bg-white p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-teal-600" />
                <div>
                  <div className="text-sm font-semibold text-slate-900">{gw.buildingName}</div>
                  <div className="font-mono text-[11px] text-slate-500">{gw.deviceIdentity}</div>
                </div>
              </div>
              <HealthBadge status={gw.heartbeatStatus} />
            </div>

            <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Hardware Model</span>
                <span className="font-medium text-slate-800 text-right">{gw.hardwareModel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">RS485 / Protocol</span>
                <span className="font-mono text-slate-800">{gw.rs485Port} · Modbus RTU</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Uplink</span>
                <span className="inline-flex items-center gap-1 font-mono text-slate-800">
                  <Wifi className="h-3 w-3 text-teal-600" /> {gw.uplink}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Firmware / Reg Map</span>
                <span className="font-mono text-slate-800">
                  {gw.firmwareVersion} / {gw.registerMapVersion}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Polling Interval</span>
                <span className="font-mono text-slate-800">{gw.pollingIntervalSec}s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Last Seen</span>
                <span className="font-mono text-slate-800">
                  {gw.lastSeen.slice(0, 19).replace('T', ' ')} IST
                </span>
              </div>
            </div>

            {/* Local Buffer Status */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <HardDrive className="h-3 w-3" /> Local Ring Buffer ({gw.bufferedRecords} queued)
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {gw.localBufferUsedPct}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100">
                <div
                  className={`h-1.5 rounded-full ${
                    gw.localBufferUsedPct > 60
                      ? 'bg-red-500'
                      : gw.localBufferUsedPct > 25
                        ? 'bg-orange-500'
                        : 'bg-teal-600'
                  }`}
                  style={{ width: `${gw.localBufferUsedPct}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Gateway Connectivity & Buffer Chart */}
      <div className="mb-6">
        <ChartCard
          title="ESP32 Gateway Buffer Utilization &amp; Packet Loss"
          subtitle="Simulated MQTT/Wi-Fi telemetry backlog and packet loss per building gateway"
          unit="%"
          dateRangeLabel="Latest Heartbeat"
          status="SIMULATED"
          exportFileName="wattwise_gateway_connectivity"
        >
          {(bind) => (
            <EChartsWrapper option={gatewayHealthOption} height={230} onChartReady={bind} />
          )}
        </ChartCard>
      </div>

      {/* Connected Simulated Energy Meter Devices (Progressive Disclosure) */}
      <DisclosureSection
        title="Device Configuration &amp; Modbus Meter Inventory"
        subtitle="Simulated RS485 buses, Modbus RTU addresses, firmware, register map versions, and poll intervals"
        badge={`${visibleMeters.length} meters`}
        defaultOpen={false}
        actions={<DataStatusBadge status="SIMULATED" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2.5">Device ID</th>
                <th className="px-3 py-2.5">Building</th>
                <th className="px-3 py-2.5">Kind</th>
                <th className="px-3 py-2.5">RS485 / Modbus Addr</th>
                <th className="px-3 py-2.5">Firmware / Reg Map</th>
                <th className="px-3 py-2.5">Poll</th>
                <th className="px-3 py-2.5">Last Seen</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleMeters.map((m) => {
                const bName = buildings.find((b) => b.id === m.buildingId)?.name ?? m.buildingId;
                return (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-semibold text-slate-900">{m.id}</td>
                    <td className="px-3 py-2">{bName}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          m.kind === 'Main Meter Reference'
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {m.kind}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono">
                      {m.rs485Bus} · Addr #{m.modbusAddress}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-600">
                      {m.firmwareVersion} / {m.registerMapVersion}
                    </td>
                    <td className="px-3 py-2 font-mono">{m.pollingIntervalSec}s</td>
                    <td className="px-3 py-2 font-mono text-slate-500">
                      {m.lastSeen.slice(11, 19)} IST
                    </td>
                    <td className="px-3 py-2">
                      <HealthBadge status={m.healthStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </DisclosureSection>
    </div>
  );
};
