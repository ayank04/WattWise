import type {
  BuildingName,
  OccupancyObservation,
  OccupancyState,
  Schedule,
  ScheduleOverride,
} from '../types/domain';
import { getIstDateParts } from '../data/seedGenerator';

const VALID_BUILDINGS: BuildingName[] = [
  'Academic Block',
  'BSN Block',
  'CV Raman Block',
  'Architecture Block',
  'Silver Jubilee Block',
];

const VALID_SESSION_TYPES: Schedule['session_type'][] = [
  'Lecture',
  'Lab',
  'Studio',
  'Seminar',
  'Exam',
  'Maintenance',
  'Event',
];

export interface TimetableParseResult {
  validRecords: Schedule[];
  errors: Array<{ rowNumber: number; message: string; rawRow: Record<string, unknown> }>;
  totalRows: number;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function normalizeDate(val: unknown): string {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${val.getUTCFullYear()}-${pad(val.getUTCMonth() + 1)}-${pad(val.getUTCDate())}`;
  }
  if (typeof val === 'number' && val > 20000 && val < 100000) {
    // Convert Excel 1900 serial date (25569 = 1970-01-01) to YYYY-MM-DD
    const utcMs = Math.round((val - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
  }
  const s = String(val ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const slashMatch = s.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2]}-${slashMatch[1]}`;
  }
  return s;
}

function normalizeTime(val: unknown): string {
  if (typeof val === 'number' && val >= 0 && val < 1) {
    // Excel fractional day
    const totalMins = Math.round(val * 24 * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const s = String(val ?? '').trim();
  const match = s.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function normalizeBool(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  return s === 'true' || s === '1' || s === 'yes' || s === 'y';
}

export async function parseTimetableFile(file: File): Promise<TimetableParseResult> {
  const XLSX = await import('xlsx');
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return { validRecords: [], errors: [{ rowNumber: 0, message: 'No sheets found in file.', rawRow: {} }], totalRows: 0 };
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const validRecords: Schedule[] = [];
  const errors: TimetableParseResult['errors'] = [];

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2; // Header is row 1
    const date = normalizeDate(raw.date);
    const start_time = normalizeTime(raw.start_time);
    const end_time = normalizeTime(raw.end_time);
    const building = String(raw.building ?? '').trim() as BuildingName;
    const floor = String(raw.floor ?? 'Ground Floor').trim() || 'Ground Floor';
    const room_or_area = String(raw.room_or_area ?? '').trim();
    const section = String(raw.section ?? 'General').trim() || 'General';
    const rawType = String(raw.session_type ?? 'Lecture').trim();
    const session_type = (
      VALID_SESSION_TYPES.find((t) => t.toLowerCase() === rawType.toLowerCase()) ??
      'Lecture'
    ) as Schedule['session_type'];

    const rowErrors: string[] = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      rowErrors.push(`Invalid date "${date}" (expected YYYY-MM-DD)`);
    }
    if (!start_time || !end_time || toMinutes(end_time) <= toMinutes(start_time)) {
      rowErrors.push(`Invalid time range "${raw.start_time}" – "${raw.end_time}"`);
    }
    if (!VALID_BUILDINGS.includes(building)) {
      rowErrors.push(`Unknown building "${building}" (must be one of the 5 campus blocks)`);
    }
    if (!room_or_area) {
      rowErrors.push('Missing room_or_area');
    }

    if (rowErrors.length > 0) {
      errors.push({ rowNumber, message: rowErrors.join('; '), rawRow: raw });
      return;
    }

    const dayComputed =
      String(raw.day ?? '').trim() ||
      getIstDateParts(`${date}T12:00:00+05:30`).dayName;

    validRecords.push({
      id: `SCH-IMP-${Date.now()}-${idx}`,
      date,
      day: dayComputed,
      start_time,
      end_time,
      building,
      floor,
      room_or_area,
      section,
      session_type,
      owner_role_optional: String(raw.owner_role_optional ?? '').trim() || undefined,
      special_session_flag: normalizeBool(raw.special_session_flag),
      approved_override: normalizeBool(raw.approved_override),
      notes: String(raw.notes ?? '').trim() || undefined,
    });
  });

  return {
    validRecords,
    errors,
    totalRows: rows.length,
  };
}

export function resolveTimetableState(
  building: BuildingName,
  timestampIso: string,
  schedules: Schedule[],
  overrides: ScheduleOverride[]
): 'Scheduled Active' | 'Unscheduled / After-Hours' | 'Approved Override' | 'Unknown' {
  const { dateStr, hour, minute } = getIstDateParts(timestampIso);
  const mins = hour * 60 + minute;

  const matchingOverride = overrides.find(
    (o) =>
      o.building === building &&
      o.date === dateStr &&
      o.status === 'Approved' &&
      mins >= toMinutes(o.start_time) &&
      mins <= toMinutes(o.end_time)
  );
  if (matchingOverride) return 'Approved Override';

  const matchingSchedule = schedules.find(
    (s) =>
      s.building === building &&
      s.date === dateStr &&
      mins >= toMinutes(s.start_time) &&
      mins <= toMinutes(s.end_time)
  );
  if (matchingSchedule) {
    return matchingSchedule.approved_override ? 'Approved Override' : 'Scheduled Active';
  }

  return 'Unscheduled / After-Hours';
}

export function resolveOccupancyState(
  buildingId: string,
  areaId: string,
  timestampIso: string,
  occupancy: OccupancyObservation[],
  timetableState: ReturnType<typeof resolveTimetableState>
): OccupancyState {
  const targetMs = Date.parse(timestampIso);
  // Look for nearest observation within 2 hours for this area or building
  let best: OccupancyObservation | undefined;
  let bestDiff = Infinity;

  for (const obs of occupancy) {
    if (obs.buildingId !== buildingId) continue;
    if (obs.areaId !== areaId && best?.areaId === areaId) continue;
    const diff = Math.abs(Date.parse(obs.timestamp) - targetMs);
    if (diff <= 2 * 60 * 60 * 1000 && diff < bestDiff) {
      best = obs;
      bestDiff = diff;
    }
  }

  if (best) {
    return best.state; // Missing stays UNKNOWN, never EMPTY
  }
  if (timetableState === 'Scheduled Active' || timetableState === 'Approved Override') {
    return 'COARSE OCCUPANCY BAND';
  }
  return 'UNKNOWN';
}
