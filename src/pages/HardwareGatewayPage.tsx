import React, { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { Activity, AlertTriangle, Cpu, Radio, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { AnimatedProgress, BentoCard, MetricCard } from '../components/ui';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { EChartsWrapper } from '../components/common/EChartsWrapper';
import { ChartCard } from '../components/charts/ChartCard';
import { HealthBadge } from '../components/common/StatusBadge';

export const HardwareGatewayPage: React.FC = () => {
  const { gateways, meters, dataQuality, buildings, globalBuildingId } = useWattWise();

  const visibleGateways =
    globalBuildingId === 'ALL'
      ? gateways
      : gateways.filter((g) => g.buildingId === globalBuildingId);

  const visibleMeters =
    globalBuildingId === 'ALL'
      ? meters
      : meters.filter((m) => m.buildingId === globalBuildingId);

  const onlineGateways = visibleGateways.filter((g) => g.heartbeatStatus === 'Online').length;
  const healthyMeters = visibleMeters.filter((m) => m.healthStatus === 'Online').length;
  const activeConnectivityIssues =
    visibleGateways.filter((g) => g.heartbeatStatus !== 'Online').length +
    visibleMeters.filter((m) => m.healthStatus !== 'Online').length;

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
        splitLine: { lineStyle: { color: '#eef2f6', type: 'dashed' } },
      },
      series: [
        {
          name: 'Local Ring Buffer (%)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: {
            color: (p) => {
              const g = sorted[p.dataIndex];
              if (!g) return '#0D9488';
              return g.heartbeatStatus === 'Offline'
                ? '#C23B3B'
                : g.heartbeatStatus === 'Warning'
                  ? '#d97706'
                  : '#0D9488';
            },
            borderRadius: [6, 6, 0, 0],
          },
          data: sorted.map((g) => g.localBufferUsedPct),
        },
        {
          name: 'Packet Loss (%)',
          type: 'bar',
          barMaxWidth: 26,
          itemStyle: { color: '#64748b', borderRadius: [6, 6, 0, 0] },
          data: sorted.map((g) => g.packetLossPct),
        },
      ],
    };
  }, [visibleGateways]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Infrastructure &amp; Health"
        breadcrumb={['WattWise Demo Campus', 'System', 'Infrastructure & Health']}
        helpText="All gateways and Modbus meter endpoints shown here are simulated virtual models; physical hardware telemetry integration is not yet active."
        description="Gateway health, meter status, reading availability, and active connectivity summary across campus buildings."
        status="SIMULATED"
        statusSuffix="Virtual Hardware Models"
      />

      {/* Four Concise Health Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Gateway Health"
          value={`${onlineGateways} / ${visibleGateways.length} Online`}
          subtext="Simulated ESP32 edge collectors"
          status="SIMULATED"
          accent={onlineGateways === visibleGateways.length ? 'teal' : 'orange'}
          icon={<Radio className="h-4 w-4" />}
        />
        <MetricCard
          label="Meter Health"
          value={`${healthyMeters} / ${visibleMeters.length} Healthy`}
          subtext="Main & sub-meter endpoints"
          status="SIMULATED"
          accent={healthyMeters === visibleMeters.length ? 'teal' : 'orange'}
          icon={<Cpu className="h-4 w-4" />}
        />
        <MetricCard
          label="Reading Availability"
          numericValue={dataQuality.overallCompletenessPct}
          decimals={2}
          suffix="%"
          subtext={`${dataQuality.missingIntervals} missing · ${dataQuality.staleIntervals} stale`}
          status="DERIVED"
          accent="teal"
          icon={<ShieldCheck className="h-4 w-4" />}
        />
        <MetricCard
          label="Connectivity Issues"
          numericValue={activeConnectivityIssues}
          decimals={0}
          subtext={
            activeConnectivityIssues === 0
              ? 'All simulated endpoints responding'
              : 'Delayed or offline hardware nodes'
          }
          status="DERIVED"
          accent={activeConnectivityIssues > 0 ? 'red' : 'teal'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
      </div>

      {/* Simple Building Gateway Summary Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="ww-section-heading">Campus Edge Gateways</h2>
          <span className="text-xs text-[var(--ww-text-secondary)]">
            Simulated edge architecture (physical meter wiring not yet active)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleGateways.map((gw) => (
            <BentoCard key={gw.id} interactive padding="sm" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#0D9488]" />
                  <div>
                    <div className="text-sm font-semibold text-[var(--ww-text-primary)]">
                      {gw.buildingName}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--ww-text-secondary)]">
                      {gw.deviceIdentity}
                    </div>
                  </div>
                </div>
                <HealthBadge status={gw.heartbeatStatus} />
              </div>

              <AnimatedProgress
                label={`Uplink: ${gw.uplink} · Buffer Usage`}
                value={gw.localBufferUsedPct}
                max={100}
                tone={
                  gw.heartbeatStatus === 'Offline'
                    ? 'red'
                    : gw.heartbeatStatus === 'Warning'
                      ? 'amber'
                      : 'teal'
                }
              />
            </BentoCard>
          ))}
        </div>
      </section>

      {/* Progressive Disclosure: Protocol Specs, Modbus Config, Buffer Chart & Meter Inventory */}
      <DisclosureSection
        title="Protocol Configuration, Modbus Registers &amp; Hardware Diagnostics"
        subtitle="Inspect simulated RS485 ports, Modbus RTU addresses, firmware versions, packet loss chart, and full meter inventory"
        badge={`${visibleMeters.length} Meters · Chart`}
        toggleLabel={{ closed: 'Show Modbus & Diagnostics', open: 'Hide Diagnostics' }}
        defaultOpen={false}
      >
        <div className="space-y-5">
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>
              <strong>Physical Meter Integration Not Yet Active:</strong> ESP32 gateways, RS485 buses, and Modbus RTU registers are simulated prototypes and perform no live circuit control.
            </span>
          </div>

          <ChartCard
            title="ESP32 Gateway Buffer Utilization &amp; Packet Loss"
            subtitle="Simulated MQTT/Wi-Fi telemetry backlog and packet loss per building gateway"
            unit="%"
            dateRangeLabel="Latest Heartbeat"
            status="SIMULATED"
            exportFileName="wattwise_gateway_connectivity"
          >
            {(bind) => (
              <EChartsWrapper option={gatewayHealthOption} height={220} onChartReady={bind} />
            )}
          </ChartCard>

          <div className="overflow-x-auto rounded-lg border border-[#E4E9ED] dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E9ED] bg-[#F8FAFB] text-[11px] uppercase text-slate-500">
                  <th className="px-3 py-2.5">Device ID</th>
                  <th className="px-3 py-2.5">Building</th>
                  <th className="px-3 py-2.5">Kind</th>
                  <th className="px-3 py-2.5">RS485 / Modbus Addr</th>
                  <th className="px-3 py-2.5">Firmware / Reg Map</th>
                  <th className="px-3 py-2.5">Poll</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9ED]">
                {visibleMeters.map((m) => {
                  const bName = buildings.find((b) => b.id === m.buildingId)?.name ?? m.buildingId;
                  return (
                    <tr key={m.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{m.id}</td>
                      <td className="px-3 py-2">{bName}</td>
                      <td className="px-3 py-2">{m.kind}</td>
                      <td className="px-3 py-2 font-mono">{m.rs485Bus} · Addr #{m.modbusAddress}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">{m.firmwareVersion} / {m.registerMapVersion}</td>
                      <td className="px-3 py-2 font-mono">{m.pollingIntervalSec}s</td>
                      <td className="px-3 py-2"><HealthBadge status={m.healthStatus} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DisclosureSection>
    </div>
  );
};
