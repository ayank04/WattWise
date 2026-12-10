import React, { useState } from 'react';
import { Building2, Check, Layers, Plus, Settings, Shield, Sliders, Users, Zap } from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { DataStatusBadge } from '../components/common/StatusBadge';
import type { Area, Circuit, UserRole } from '../types/domain';

export const AdminConfigPage: React.FC = () => {
  const {
    campus,
    buildings,
    floors,
    areas,
    circuits,
    meters,
    channels,
    tariff,
    emissionFactor,
    thresholds,
    users,
    overrides,
    permissions,
    updateCampus,
    updateBuilding,
    updateCircuit,
    addFloor,
    addArea,
    updateTariff,
    updateEmissionFactor,
    updateThresholds,
    updateUserRole,
  } = useWattWise();

  const [savedToast, setSavedToast] = useState<string>('');
  const [newFloorBuildingId, setNewFloorBuildingId] = useState(buildings[0]?.id ?? 'BLD-ACA');
  const [newFloorName, setNewFloorName] = useState('');
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaType, setNewAreaType] = useState<Area['areaType']>('Classroom');
  const [editingCircuit, setEditingCircuit] = useState<Circuit | null>(null);

  const flashSaved = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 2500);
  };

  const canAdmin = permissions.canEditConfig;

  return (
    <div>
      <PageHeader
        title="Administration"
        breadcrumb={['WattWise Demo Campus', 'System', 'Administration']}
        description="Everyday settings (campus identity, tariff, CO2 conversion factor, user roles) and expandable advanced system configuration."
        status="SIMULATED"
        statusSuffix="LocalStorage Persistence"
      />

      {!canAdmin && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <strong>Read-Only Demo View:</strong> Switch the top-bar role to{' '}
          <strong>Administrator</strong> to modify campus configuration, thresholds, or user roles.
        </div>
      )}

      {savedToast && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-medium text-teal-900">
          <Check className="h-4 w-4 text-teal-600" />
          {savedToast}
        </div>
      )}

      {/* Top Config Cards: Tariff, Emission Factor, Campus Identity */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Campus Identity */}
        <div className="ww-card border-[#E4E9ED] bg-white p-5 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Building2 className="h-4 w-4 text-teal-600" /> Campus &amp; Data Source
            </span>
            <DataStatusBadge status={campus.dataStatus} />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Campus Name</label>
            <input
              type="text"
              disabled={!canAdmin}
              value={campus.name}
              onChange={(e) => updateCampus({ ...campus, name: e.target.value })}
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Campus Location / Context</label>
            <input
              type="text"
              disabled={!canAdmin}
              value={campus.location}
              onChange={(e) => updateCampus({ ...campus, location: e.target.value })}
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 disabled:bg-slate-50"
            />
          </div>
          <div className="rounded bg-slate-50 p-2.5 text-[11px] text-slate-600">
            Timezone: <strong className="font-mono">{campus.timezone}</strong> · Data Source:{' '}
            <strong>Synthetic JSON/TS + LocalStorage</strong> (FastAPI-compatible schema)
          </div>
        </div>

        {/* Tariff Configuration */}
        <div className="ww-card border-[#E4E9ED] bg-white p-5 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <Settings className="h-4 w-4 text-teal-600" /> Illustrative Marginal Tariff
            </span>
            <DataStatusBadge status="ESTIMATED" />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Marginal Rate (₹ / kWh)</label>
            <input
              type="number"
              step="0.25"
              disabled={!canAdmin}
              value={tariff.marginalRateInrPerKwh}
              onChange={(e) => {
                updateTariff({
                  ...tariff,
                  marginalRateInrPerKwh: Math.max(0, Number(e.target.value) || 0),
                });
                flashSaved('Tariff updated');
              }}
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Tariff Version</label>
            <input
              type="text"
              disabled={!canAdmin}
              value={tariff.version}
              onChange={(e) => updateTariff({ ...tariff, version: e.target.value })}
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono disabled:bg-slate-50"
            />
          </div>
          <p className="text-[11px] text-slate-500">{tariff.notes}</p>
        </div>

        {/* CO2 Conversion Factor Configuration */}
        <div className="ww-card border-[#E4E9ED] bg-white p-5 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900" title="Technical term: Emission Factor">
              <Zap className="h-4 w-4 text-teal-600" /> CO2 Conversion Factor (FY 2025–26)
            </span>
            <DataStatusBadge status="ESTIMATED" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-slate-500 mb-1">Factor (kg CO2/kWh)</label>
              <input
                type="number"
                step="0.005"
                disabled={!canAdmin}
                value={emissionFactor.kgCo2PerKwh}
                onChange={(e) => {
                  updateEmissionFactor({
                    ...emissionFactor,
                    kgCo2PerKwh: Math.max(0, Number(e.target.value) || 0),
                  });
                  flashSaved('Emission factor updated');
                }}
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono font-semibold disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Fiscal Year</label>
              <input
                type="text"
                disabled={!canAdmin}
                value={emissionFactor.fiscalYear}
                onChange={(e) =>
                  updateEmissionFactor({ ...emissionFactor, fiscalYear: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono disabled:bg-slate-50"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-500 mb-1">Factor Version</label>
            <input
              type="text"
              disabled={!canAdmin}
              value={emissionFactor.version}
              onChange={(e) =>
                updateEmissionFactor({ ...emissionFactor, version: e.target.value })
              }
              className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono disabled:bg-slate-50"
            />
          </div>
        </div>
      </div>

      {/* Everyday Setting: User Roles (Prototype RBAC Demo) */}
      <div className="ww-card mb-6 border-[#E4E9ED] bg-white p-5 text-xs">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              User &amp; Role Management (Demo RBAC)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Shield className="h-3 w-3" /> Prototype permissions only
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <div>
                <div className="font-semibold text-slate-900">{u.name}</div>
                <div className="text-[11px] text-slate-500">
                  {u.email} · {u.department}
                </div>
              </div>
              <select
                disabled={!canAdmin}
                value={u.role}
                onChange={(e) => {
                  updateUserRole(u.id, e.target.value as UserRole);
                  flashSaved(`Updated role for ${u.name}`);
                }}
                className="rounded border border-slate-300 bg-white px-2 py-1 font-medium disabled:bg-slate-100"
              >
                {(['Viewer', 'Reviewer', 'Action Approver', 'Administrator'] as UserRole[]).map(
                  (r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  )
                )}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Advanced System Configuration (Progressive Disclosure) */}
      <DisclosureSection
        title="Advanced System Configuration"
        subtitle="Minimum Detection Duration &amp; unusual consumption thresholds, building main meters, floor/area builder, and 20 Connected Area mappings"
        badge="5 Blocks · 20 Circuits"
        defaultOpen={false}
      >
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 text-xs">
            <div className="mb-3 flex items-center gap-2">
              <Sliders className="h-4 w-4 text-orange-600" />
              <h2 className="text-sm font-semibold text-slate-900" title="Technical term: Persistence Threshold & Anomaly Detection Rules">
                Minimum Detection Duration &amp; Unusual Consumption Rules
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-slate-500 mb-1">After-Hours Deviation (%)</label>
                <input
                  type="number"
                  disabled={!canAdmin}
                  value={thresholds.afterHoursDeviationPct}
                  onChange={(e) =>
                    updateThresholds({
                      ...thresholds,
                      afterHoursDeviationPct: Number(e.target.value),
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Unoccupied Draw Threshold (kW)</label>
                <input
                  type="number"
                  step="0.5"
                  disabled={!canAdmin}
                  value={thresholds.unoccupiedKwThreshold}
                  onChange={(e) =>
                    updateThresholds({
                      ...thresholds,
                      unoccupiedKwThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Spike Multiplier (× baseline)</label>
                <input
                  type="number"
                  step="0.05"
                  disabled={!canAdmin}
                  value={thresholds.spikeZScoreMultiplier}
                  onChange={(e) =>
                    updateThresholds({
                      ...thresholds,
                      spikeZScoreMultiplier: Number(e.target.value),
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-50"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Base-load Drift (%)</label>
                <input
                  type="number"
                  disabled={!canAdmin}
                  value={thresholds.baseloadDriftPct}
                  onChange={(e) =>
                    updateThresholds({
                      ...thresholds,
                      baseloadDriftPct: Number(e.target.value),
                    })
                  }
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono disabled:bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Building & Main-Meter Configuration + Floor/Area Addition */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs lg:col-span-7">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Buildings &amp; Main-Meter Reference Configuration (All 5 Blocks)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <th className="px-2.5 py-2">Building Name</th>
                  <th className="px-2.5 py-2">Main Meter Ref</th>
                  <th className="px-2.5 py-2">Operating Hours</th>
                  <th className="px-2.5 py-2 text-right">Floors / Areas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {buildings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-2.5 py-2 font-semibold text-slate-900">{b.name}</td>
                    <td className="px-2.5 py-2">
                      <input
                        type="text"
                        disabled={!canAdmin}
                        value={b.mainMeterId}
                        onChange={(e) => updateBuilding({ ...b, mainMeterId: e.target.value })}
                        className="w-32 rounded border border-slate-300 px-2 py-1 font-mono text-[11px] disabled:bg-slate-50"
                      />
                    </td>
                    <td className="px-2.5 py-2">
                      <input
                        type="text"
                        disabled={!canAdmin}
                        value={b.operatingHours}
                        onChange={(e) => updateBuilding({ ...b, operatingHours: e.target.value })}
                        className="w-36 rounded border border-slate-300 px-2 py-1 font-mono text-[11px] disabled:bg-slate-50"
                      />
                    </td>
                    <td className="px-2.5 py-2 text-right font-mono text-slate-600">
                      {floors.filter((f) => f.buildingId === b.id).length}F /{' '}
                      {areas.filter((a) => a.buildingId === b.id).length}A
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Floor / Area & Timetable Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Floor &amp; Area Configuration + Special Sessions ({overrides.length})
            </h2>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="font-semibold text-slate-800">Add Floor / Area to Building</div>
            <select
              disabled={!canAdmin}
              value={newFloorBuildingId}
              onChange={(e) => setNewFloorBuildingId(e.target.value)}
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                disabled={!canAdmin}
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder="New floor name (e.g., Third Floor)"
                className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5"
              />
              <button
                type="button"
                disabled={!canAdmin || !newFloorName.trim()}
                onClick={() => {
                  addFloor(newFloorBuildingId, newFloorName.trim());
                  setNewFloorName('');
                  flashSaved('Floor added');
                }}
                className="inline-flex items-center gap-1 rounded bg-[#0B1E36] px-2.5 py-1.5 font-medium text-white disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> Floor
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                disabled={!canAdmin}
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                placeholder="New area name (e.g., Robotics Lab)"
                className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5"
              />
              <select
                disabled={!canAdmin}
                value={newAreaType}
                onChange={(e) => setNewAreaType(e.target.value as Area['areaType'])}
                className="rounded border border-slate-300 bg-white px-2 py-1.5"
              >
                <option value="Classroom">Classroom</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Studio">Studio</option>
                <option value="Common Area">Common Area</option>
              </select>
              <button
                type="button"
                disabled={!canAdmin || !newAreaName.trim()}
                onClick={() => {
                  const firstFl = floors.find((f) => f.buildingId === newFloorBuildingId);
                  if (firstFl) {
                    addArea(newFloorBuildingId, firstFl.id, newAreaName.trim(), newAreaType);
                    setNewAreaName('');
                    flashSaved('Area added');
                  }
                }}
                className="inline-flex items-center gap-1 rounded bg-teal-600 px-2.5 py-1.5 font-medium text-white disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> Area
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="font-semibold text-slate-800">Meter &amp; Channel Inventory</div>
            <div className="mt-1 text-slate-600">
              {meters.length} Modbus meters · {channels.length} configured channels ·{' '}
              {overrides.length} approved timetable overrides
            </div>
          </div>
        </div>
      </div>

      {/* Editable Circuit Mapping Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Synthetic Circuit &amp; Meter Channel Mappings (Editable — 20 Circuits)
            </h2>
            <p className="text-[11px] text-slate-500">
              These are synthetic demo mappings and must not be presented as confirmed physical breaker mappings.
            </p>
          </div>
          <DataStatusBadge status="SIMULATED" labelSuffix="SYNTHETIC MAPPINGS" />
        </div>

        {editingCircuit && (
          <div className="mb-4 rounded-lg border border-teal-200 bg-teal-50/50 p-3 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">Circuit Name</label>
              <input
                type="text"
                value={editingCircuit.name}
                onChange={(e) => setEditingCircuit({ ...editingCircuit, name: e.target.value })}
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">Mapping Status</label>
              <select
                value={editingCircuit.mappingStatus}
                onChange={(e) =>
                  setEditingCircuit({
                    ...editingCircuit,
                    mappingStatus: e.target.value as Circuit['mappingStatus'],
                  })
                }
                className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="Synthetic Demo Mapping">Synthetic Demo Mapping</option>
                <option value="Shared Feeder">Shared Feeder</option>
                <option value="Needs Field Verification">Needs Field Verification</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-600 mb-1">Daytime Base (kW)</label>
              <input
                type="number"
                step="0.5"
                value={editingCircuit.expectedDaytimeKw}
                onChange={(e) =>
                  setEditingCircuit({
                    ...editingCircuit,
                    expectedDaytimeKw: Number(e.target.value),
                  })
                }
                className="w-24 rounded border border-slate-300 bg-white px-2 py-1.5 font-mono"
              />
            </div>
            <button
              onClick={() => {
                updateCircuit(editingCircuit);
                setEditingCircuit(null);
                flashSaved(`Saved ${editingCircuit.id}`);
              }}
              className="rounded bg-teal-600 px-3 py-1.5 font-medium text-white"
            >
              Save
            </button>
            <button
              onClick={() => setEditingCircuit(null)}
              className="rounded border border-slate-300 bg-white px-3 py-1.5"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Circuit ID</th>
                <th className="px-3 py-2">Building</th>
                <th className="px-3 py-2">Circuit Name</th>
                <th className="px-3 py-2">Meter / Channel</th>
                <th className="px-3 py-2">Mapping Status</th>
                <th className="px-3 py-2 text-right">Day / Night (kW)</th>
                <th className="px-3 py-2 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {circuits.map((c) => {
                const bName = buildings.find((b) => b.id === c.buildingId)?.name ?? c.buildingId;
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono">{c.id}</td>
                    <td className="px-3 py-2">{bName}</td>
                    <td className="px-3 py-2 font-semibold text-slate-900">{c.name}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">
                      {c.meterId} / {c.channelId}
                    </td>
                    <td className="px-3 py-2">{c.mappingStatus}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {c.expectedDaytimeKw} / {c.expectedNightBaseloadKw}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        disabled={!canAdmin}
                        onClick={() => setEditingCircuit(c)}
                        className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium hover:bg-slate-100 disabled:opacity-40"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      </DisclosureSection>
    </div>
  );
};
