import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  ShieldAlert,
  Upload,
  Users,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { DataStatusBadge } from '../components/common/StatusBadge';
import { parseTimetableFile, type TimetableParseResult } from '../services/contextService';
import { downloadCsv } from '../services/exportService';
import type { BuildingName } from '../types/domain';

export const TimetableOccupancyPage: React.FC = () => {
  const {
    buildings,
    schedules,
    overrides,
    occupancy,
    addSchedules,
    addOverride,
    permissions,
    currentActorName,
    globalBuildingId,
    setGlobalBuildingId,
  } = useWattWise();

  const [dateFilter, setDateFilter] = useState<string>('ALL');
  const [dayFilter, setDayFilter] = useState<string>('ALL');

  const buildingFilterName =
    globalBuildingId === 'ALL'
      ? 'ALL'
      : (buildings.find((b) => b.id === globalBuildingId)?.name ?? 'ALL');

  // Upload & progressive disclosure controls
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [parseResult, setParseResult] = useState<TimetableParseResult | null>(null);
  const [uploadFilename, setUploadFilename] = useState<string>('');
  const [importSuccessMsg, setImportSuccessMsg] = useState<string>('');

  // Override form state
  const [ovrBuilding, setOvrBuilding] = useState<BuildingName>('Academic Block');
  const [ovrFloor, setOvrFloor] = useState('First Floor');
  const [ovrArea, setOvrArea] = useState('Lecture Wing A & B');
  const [ovrDate, setOvrDate] = useState('2026-12-09');
  const [ovrStart, setOvrStart] = useState('19:00');
  const [ovrEnd, setOvrEnd] = useState('22:00');
  const [ovrReason, setOvrReason] = useState('');

  const uniqueDates = useMemo(
    () => Array.from(new Set(schedules.map((s) => s.date))).sort(),
    [schedules]
  );

  const filteredSchedules = useMemo(
    () =>
      schedules.filter((s) => {
        if (buildingFilterName !== 'ALL' && s.building !== buildingFilterName) return false;
        if (dateFilter !== 'ALL' && s.date !== dateFilter) return false;
        if (dayFilter !== 'ALL' && s.day !== dayFilter) return false;
        return true;
      }),
    [schedules, buildingFilterName, dateFilter, dayFilter]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadFilename(file.name);
    setImportSuccessMsg('');
    const result = await parseTimetableFile(file);
    setParseResult(result);
    e.target.value = '';
  };

  const handleCommitImport = () => {
    if (!parseResult || parseResult.validRecords.length === 0) return;
    addSchedules(parseResult.validRecords);
    setImportSuccessMsg(
      `Imported ${parseResult.validRecords.length} validated timetable records from ${uploadFilename}.`
    );
    setParseResult(null);
  };

  const handleDownloadSampleCsv = () => {
    downloadCsv(
      'wattwise_timetable_sample.csv',
      [
        'date',
        'day',
        'start_time',
        'end_time',
        'building',
        'floor',
        'room_or_area',
        'section',
        'session_type',
        'owner_role_optional',
        'special_session_flag',
        'approved_override',
        'notes',
      ],
      [
        [
          '2026-12-09',
          'Wed',
          '18:30',
          '21:00',
          'Academic Block',
          'Second Floor',
          'CS Lab Complex 201',
          'Hackathon Practice',
          'Lab',
          'Lab Coordinator',
          'true',
          'true',
          'Evening CodeRed prep session',
        ],
        [
          '2026-12-09',
          'Wed',
          '14:00',
          '16:00',
          'Unknown Block',
          'Ground Floor',
          'Room 101',
          'Test',
          'Lecture',
          '',
          'false',
          'false',
          'Intentional invalid building row for validation demo',
        ],
      ]
    );
  };

  const handleCreateOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ovrReason.trim()) return;
    addOverride({
      building: ovrBuilding,
      floor: ovrFloor,
      room_or_area: ovrArea,
      date: ovrDate,
      start_time: ovrStart,
      end_time: ovrEnd,
      reason: ovrReason.trim(),
      approvedBy: `${currentActorName} (Demo)`,
      status: 'Approved',
    });
    setOvrReason('');
  };

  return (
    <div>
      <PageHeader
        title="Timetable &amp; Occupancy"
        breadcrumb={['WattWise Demo Campus', 'Monitoring', 'Timetable & Occupancy']}
        description="Campus operating schedules, approved after-hours overrides, and privacy-safe coarse occupancy context."
        status="SIMULATED"
        statusSuffix="Schedule Context Engine"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowImportPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                showImportPanel
                  ? 'border-teal-600 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Import CSV / XLSX
            </button>
            <button
              type="button"
              onClick={() => setShowOverrideForm((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                showOverrideForm
                  ? 'border-orange-500 bg-orange-50 text-orange-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Plus className="h-3.5 w-3.5" /> Request Override
            </button>
            <button
              onClick={handleDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Sample CSV
            </button>
          </div>
        }
      />

      {/* Operating Schedules Table (Default Front-and-Center View) */}
      <div className="ww-card mb-6 border-[#E4E9ED] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Campus Operating Schedules ({filteredSchedules.length} records)
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              value={globalBuildingId}
              onChange={(e) => setGlobalBuildingId(e.target.value)}
              aria-label="Filter timetable by building"
              className="rounded border border-slate-300 px-2.5 py-1.5"
            >
              <option value="ALL">All 5 Buildings</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1.5 font-mono"
            >
              <option value="ALL">All Dates</option>
              {uniqueDates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
              className="rounded border border-slate-300 px-2.5 py-1.5"
            >
              <option value="ALL">All Days</option>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <th className="px-3 py-2">Date / Day</th>
                <th className="px-3 py-2">Window (IST)</th>
                <th className="px-3 py-2">Building</th>
                <th className="px-3 py-2">Floor / Area</th>
                <th className="px-3 py-2">Section / Type</th>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSchedules.slice(0, 40).map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-mono">
                    {s.date} ({s.day})
                  </td>
                  <td className="px-3 py-2 font-mono">
                    {s.start_time}–{s.end_time}
                  </td>
                  <td className="px-3 py-2 font-medium text-slate-900">{s.building}</td>
                  <td className="px-3 py-2">
                    {s.floor} · {s.room_or_area}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-medium">{s.section}</span>{' '}
                    <span className="text-slate-500">({s.session_type})</span>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{s.owner_role_optional || '—'}</td>
                  <td className="px-3 py-2">
                    {s.approved_override ? (
                      <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                        Approved Override
                      </span>
                    ) : s.special_session_flag ? (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Special Session
                      </span>
                    ) : (
                      <span className="text-slate-400">Regular</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Override History & Aggregate Occupancy Context */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="ww-card border-[#E4E9ED] bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Approved Overrides &amp; Special Sessions ({overrides.length})
          </h2>
          <div className="space-y-2.5">
            {overrides.map((o) => (
              <div key={o.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {o.building} · {o.room_or_area}
                  </span>
                  <span className="rounded bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                    {o.status}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-600">
                  {o.date} · {o.start_time} – {o.end_time} IST
                </div>
                <p className="mt-1 text-slate-700">{o.reason}</p>
                <div className="mt-1 text-[11px] text-slate-500">Approved by: {o.approvedBy}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Aggregate Occupancy Context (Never Individual Student Tracking) */}
        <div className="ww-card border-[#E4E9ED] bg-white p-5">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-semibold text-slate-900">
                Aggregate Occupancy Context (Privacy-Safe)
              </h2>
            </div>
            <DataStatusBadge status="SIMULATED" />
          </div>
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-sky-700" />
            <span>
              Supported states: <code>PRESENT</code>, <code>ABSENT</code>,{' '}
              <code>COARSE OCCUPANCY BAND</code>, <code>UNKNOWN</code>. Missing occupancy is always{' '}
              <strong>UNKNOWN</strong> (never EMPTY). Never tracks individual students.
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-2">Building / Area</th>
                  <th className="py-2 px-2">State</th>
                  <th className="py-2 px-2">Band</th>
                  <th className="py-2 pl-2">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {occupancy.map((occ) => {
                  const bName =
                    buildings.find((b) => b.id === occ.buildingId)?.name ?? occ.buildingId;
                  return (
                    <tr key={occ.id}>
                      <td className="py-2 pr-2">
                        <div className="font-medium text-slate-900">{bName}</div>
                        <div className="text-[11px] text-slate-500">{occ.areaName}</div>
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            occ.state === 'PRESENT'
                              ? 'bg-teal-50 text-teal-800'
                              : occ.state === 'ABSENT'
                                ? 'bg-orange-50 text-orange-800'
                                : occ.state === 'COARSE OCCUPANCY BAND'
                                  ? 'bg-sky-50 text-sky-800'
                                  : 'bg-slate-200 text-slate-800'
                          }`}
                        >
                          {occ.state}
                        </span>
                      </td>
                      <td className="py-2 px-2 font-mono">{occ.coarseBand ?? '—'}</td>
                      <td className="py-2 pl-2 text-slate-600">{occ.source}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Progressive Disclosure: Imports & Override Submission */}
      {(showImportPanel || showOverrideForm || parseResult !== null) && (
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {(showImportPanel || parseResult !== null) && (
            <div className={`rounded-xl border border-slate-200 bg-slate-50/70 p-5 ${showOverrideForm ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-teal-700" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Import Timetable (CSV / XLSX)
                  </h2>
                </div>
                <DataStatusBadge status="SIMULATED" labelSuffix="IN-BROWSER PARSER" />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Supports <code>.csv</code> and <code>.xlsx</code> files matching fields:{' '}
                <code className="font-mono text-[11px]">
                  date, day, start_time, end_time, building, floor, room_or_area, section, session_type,
                  owner_role_optional, special_session_flag, approved_override, notes
                </code>
              </p>

              <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-white px-4 py-5 text-xs font-medium text-slate-700 hover:border-teal-500 hover:bg-teal-50/30">
                <Upload className="h-4 w-4 text-teal-600" />
                <span>Upload CSV or XLSX Timetable File</span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {importSuccessMsg && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                  <span>{importSuccessMsg}</span>
                </div>
              )}

              {parseResult && (
                <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-900">
                      Validation Preview: {uploadFilename} ({parseResult.totalRows} rows)
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded bg-teal-50 px-2 py-0.5 font-medium text-teal-800">
                        {parseResult.validRecords.length} Valid
                      </span>
                      <span className="rounded bg-red-50 px-2 py-0.5 font-medium text-red-700">
                        {parseResult.errors.length} Errors
                      </span>
                    </div>
                  </div>

                  {parseResult.errors.length > 0 && (
                    <div className="max-h-32 overflow-y-auto rounded border border-red-200 bg-red-50/70 p-2.5 text-xs text-red-800">
                      <div className="mb-1 flex items-center gap-1 font-semibold">
                        <AlertCircle className="h-3.5 w-3.5" /> Import Validation Errors
                      </div>
                      {parseResult.errors.map((err, i) => (
                        <div key={i} className="font-mono text-[11px]">
                          Row {err.rowNumber}: {err.message}
                        </div>
                      ))}
                    </div>
                  )}

                  {parseResult.validRecords.length > 0 && (
                    <div>
                      <div className="max-h-36 overflow-auto rounded border border-slate-200">
                        <table className="w-full text-left text-[11px]">
                          <thead className="bg-slate-50 text-slate-500">
                            <tr>
                              <th className="px-2 py-1.5">Date</th>
                              <th className="px-2 py-1.5">Time</th>
                              <th className="px-2 py-1.5">Building</th>
                              <th className="px-2 py-1.5">Area</th>
                              <th className="px-2 py-1.5">Type</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {parseResult.validRecords.slice(0, 10).map((r) => (
                              <tr key={r.id}>
                                <td className="px-2 py-1 font-mono">{r.date}</td>
                                <td className="px-2 py-1 font-mono">
                                  {r.start_time}–{r.end_time}
                                </td>
                                <td className="px-2 py-1">{r.building}</td>
                                <td className="px-2 py-1">{r.room_or_area}</td>
                                <td className="px-2 py-1">{r.session_type}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <button
                        onClick={handleCommitImport}
                        disabled={!permissions.canEditConfig && !permissions.canReviewAnomalies}
                        className="mt-3 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-500 disabled:opacity-50"
                      >
                        Commit {parseResult.validRecords.length} Valid Records to Timetable
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {showOverrideForm && (
            <div className={`rounded-xl border border-slate-200 bg-white p-5 ${showImportPanel || parseResult ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-orange-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Log Approved After-Hours Override
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500">Suppresses false after-hours alerts</span>
              </div>
              <form onSubmit={handleCreateOverride} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-600 mb-1">Building</label>
                    <select
                      value={ovrBuilding}
                      onChange={(e) => setOvrBuilding(e.target.value as BuildingName)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                    >
                      {buildings.map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Date</label>
                    <input
                      type="date"
                      value={ovrDate}
                      onChange={(e) => setOvrDate(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-600 mb-1">Floor</label>
                    <input
                      type="text"
                      value={ovrFloor}
                      onChange={(e) => setOvrFloor(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Room / Area</label>
                    <input
                      type="text"
                      value={ovrArea}
                      onChange={(e) => setOvrArea(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-600 mb-1">Start Time (IST)</label>
                    <input
                      type="time"
                      value={ovrStart}
                      onChange={(e) => setOvrStart(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">End Time (IST)</label>
                    <input
                      type="time"
                      value={ovrEnd}
                      onChange={(e) => setOvrEnd(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Justification / Special Session Reason</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Approved overnight lab calibration"
                    value={ovrReason}
                    onChange={(e) => setOvrReason(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!permissions.canReviewAnomalies}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#0B1E36] px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Approve &amp; Record Override
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {!showImportPanel && !showOverrideForm && parseResult === null && (
        <DisclosureSection
          title="Import Schedules (CSV / XLSX) &amp; Override Validation Tools"
          subtitle="Open the importer or request an approved after-hours exception"
          badge="Upload &amp; Overrides"
          defaultOpen={false}
          actions={
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowImportPanel(true)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Open CSV/XLSX Upload
              </button>
              <button
                type="button"
                onClick={() => setShowOverrideForm(true)}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              >
                Open Override Form
              </button>
            </div>
          }
        >
          <p className="text-xs text-slate-600">
            Use the toolbar buttons above or in the page header to upload a `.csv` / `.xlsx` timetable file with validation preview or record an approved after-hours override.
          </p>
        </DisclosureSection>
      )}
    </div>
  );
};
