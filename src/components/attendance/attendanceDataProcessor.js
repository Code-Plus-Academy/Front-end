/**
 * Attendance data processor — live API data only.
 *
 * There is deliberately no bundled roster, canonical sheet snapshot, static
 * date list, or fallback attendance/payout calculation in this module. When
 * the backend returns no live data (or has not responded yet), every
 * processor returns empty structures so the UI shows an honest empty state
 * instead of fabricated August/September records.
 */

/** Months from the API (data actually present); academic window is only a pre-load fallback. */
export function getAvailableMonths(liveData) {
  const opts = liveData?.available_month_options;
  if (Array.isArray(opts) && opts.length) {
    const labels = opts.map(o => (typeof o === 'string' ? o : o?.label)).filter(Boolean);
    if (labels.length) return labels;
  }
  const months = liveData?.available_months;
  if (Array.isArray(months) && months.length && months.every(m => /\d{4}/.test(String(m)))) return months;
  return ACADEMIC_MONTHS;
}

export const ACADEMIC_MONTHS = [
  'August 2026',
  'September 2026',
  'October 2026',
  'November 2026',
  'December 2026',
  'January 2027',
  'February 2027',
];

/** Fields that can identify a student's programme / class / work department. */
const DEPARTMENT_FIELDS = [
  'programme',
  'program',
  'student_class',
  'class',
  'class_name',
  'work_department',
  'workDepartment',
  'department',
];

const SEARCH_FIELDS = [
  'name',
  'student_name',
  'displayName',
  'display_name',
  'roll_no',
  'roll_number',
  'student_id',
  'id',
  'programme',
  'program',
  'student_class',
  'class',
  'class_name',
  'work_department',
  'workDepartment',
  'department',
  'email',
  'status',
  'attendance_status',
  'ai_status',
];

/**
 * Normalizes a programme/class/department value for comparison:
 * trims, collapses inner whitespace, and upper-cases.
 * e.g. "  sdo " -> "SDO", "ty  bcs" -> "TY BCS".
 */
export function normalizeAttendanceValue(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, ' ').toUpperCase();
}

/**
 * Canonical taxonomy aliases. Sheet/backend labels have historically
 * included misspellings and variants (Comers, Economic, Math) for the
 * same department; they must collapse to one filter option and match
 * records carrying any variant.
 */
const TAXONOMY_ALIASES = new Map([
  ['COMERS', 'Commerce'], ['COMMERCE', 'Commerce'], ['COM', 'Commerce'],
  ['ECONOMIC', 'Economics'], ['ECONOMICS', 'Economics'], ['ECO', 'Economics'],
  ['MATH', 'Mathematics'], ['MATHS', 'Mathematics'], ['MATHEMATICS', 'Mathematics'],
  ['PHY', 'Physics'], ['PHYSICS', 'Physics'],
  ['CHEM', 'Chemistry'], ['CHEMISTRY', 'Chemistry'],
  ['BIO', 'Biology'], ['BIOLOGY', 'Biology'],
  ['ENG', 'English'], ['ENGLISH', 'English'],
  ['COMP SCI', 'Computer Science'], ['COMPUTER SCIENCE', 'Computer Science'],
  ['CS', 'Computer Science'],
]);

/** Canonical comparison key: punctuation-insensitive, alias-resolved. */
export function canonicalAttendanceKey(value) {
  const normalized = normalizeAttendanceValue(value).replace(/[._/-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const alias = TAXONOMY_ALIASES.get(normalized);
  return alias ? normalizeAttendanceValue(alias) : normalized;
}

/** Canonical display label for a department/programme/class value. */
export function canonicalDepartmentLabel(value) {
  const label = cleanValue(value);
  if (!label) return '';
  return TAXONOMY_ALIASES.get(normalizeAttendanceValue(label).replace(/[._/-]+/g, ' ').trim()) || label;
}

/**
 * Dedupe department options case-insensitively and by canonical alias,
 * keeping the canonical display label (Comers + Commerce -> Commerce).
 */
export function dedupeDepartmentOptions(options) {
  const seen = new Set();
  const result = [];
  for (const raw of asArray(options)) {
    const label = canonicalDepartmentLabel(optionLabel(raw));
    const key = canonicalAttendanceKey(label);
    if (!label || seen.has(key)) continue;
    seen.add(key);
    result.push(label);
  }
  return result;
}

function cleanValue(value) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\s+/g, ' ');
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

/** All programme/class/work-department values present on one live record. */
export function getRecordDepartmentValues(record) {
  if (!record || typeof record !== 'object') return [];
  const values = [];
  for (const field of DEPARTMENT_FIELDS) {
    const value = cleanValue(record[field]);
    if (value && !values.some(v => canonicalAttendanceKey(v) === canonicalAttendanceKey(value))) {
      values.push(value);
    }
  }
  return values;
}

function optionLabel(option) {
  if (option === null || option === undefined) return '';
  if (typeof option === 'object') {
    return cleanValue(
      option.value ?? option.label ?? option.department ?? option.name ??
      option.programme ?? option.student_class ?? option.class ?? option.work_department ?? ''
    );
  }
  return cleanValue(option);
}

/**
 * Department / programme / class filter options from the *complete* live
 * dataset — never just the records shown for one selected date.
 *
 * Accepts either:
 *  - an array of live records, or
 *  - a live API payload object; backend `department_options` are kept first
 *    (so SDO is present whenever the backend provides it), then values found
 *    across `all_submissions`, `records`, `submissions`, and `students`.
 */
export function getDepartmentOptions(input) {
  const options = [];
  const seen = new Set();
  const add = (raw) => {
    const label = canonicalDepartmentLabel(optionLabel(raw));
    const key = canonicalAttendanceKey(label);
    if (!label || seen.has(key)) return;
    seen.add(key);
    options.push(label);
  };
  const addFromRecords = (records) => {
    for (const record of asArray(records)) {
      for (const value of getRecordDepartmentValues(record)) add(value);
    }
  };

  if (Array.isArray(input)) {
    addFromRecords(input);
    return options;
  }
  if (!input || typeof input !== 'object') return options;

  for (const option of asArray(input.department_options)) add(option);
  addFromRecords(input.all_submissions);
  addFromRecords(input.records);
  addFromRecords(input.submissions);
  addFromRecords(input.students);
  if (input.student) addFromRecords([input.student]);
  return options;
}

/**
 * True when a live record belongs to the selected programme / class /
 * work department / legacy department (normalized exact match).
 * 'all' / empty selection matches everything.
 */
export function recordMatchesDepartment(record, selectedDepartment) {
  const selected = canonicalAttendanceKey(selectedDepartment);
  if (!selected || selected === 'ALL') return true;
  return getRecordDepartmentValues(record)
    .some(value => canonicalAttendanceKey(value) === selected);
}

/**
 * Partial, case-insensitive search across name, roll, programme, class,
 * work department, legacy department, email, and status fields.
 * Every whitespace-separated term must match somewhere on the record.
 */
export function recordMatchesSearch(record, query) {
  const terms = cleanValue(query).toLowerCase().split(' ').filter(Boolean);
  if (terms.length === 0) return true;
  if (!record || typeof record !== 'object') return false;
  const nested = (record.student && typeof record.student === 'object') ? record.student : {};
  const values = [
    ...SEARCH_FIELDS.map(field => cleanValue(record[field] ?? nested[field])),
    cleanValue(record.displayName ?? nested.displayName),
    // Any other primitive live field (canonical department spellings
    // included) so a backend-returned student is never hidden merely
    // because its label lives in a field we did not anticipate.
    ...Object.values(record).filter(v => ['string', 'number'].includes(typeof v)).map(cleanValue),
    ...getRecordDepartmentValues(record).map(canonicalDepartmentLabel),
  ];
  const haystack = values.filter(Boolean).join(' ').toLowerCase();
  return terms.every(term => haystack.includes(term) ||
    haystack.includes(canonicalDepartmentLabel(term).toLowerCase()));
}

/** Display label derived only from live student fields. */
export function getStudentDisplayName(student) {
  if (!student || typeof student !== 'object') return '';
  if (cleanValue(student.displayName)) return cleanValue(student.displayName);
  if (cleanValue(student.display_name)) return cleanValue(student.display_name);
  const id = cleanValue(student.id ?? student.student_id ?? student.roll_no ?? student.roll_number);
  const name = cleanValue(student.student_name ?? student.name);
  const parts = [
    cleanValue(student.programme ?? student.program),
    cleanValue(student.student_class ?? student.class ?? student.class_name),
    cleanValue(student.work_department ?? student.workDepartment),
  ].filter((value, index, all) =>
    value && all.findIndex(v => normalizeAttendanceValue(v) === normalizeAttendanceValue(value)) === index);
  // Legacy department only when none of the separated fields are present.
  if (parts.length === 0 && cleanValue(student.department)) parts.push(cleanValue(student.department));
  const base = [id ? `#${id}` : '', name].filter(Boolean).join(' ');
  return parts.length > 0 ? `${base} (${parts.join(' • ')})`.trim() : base;
}

/** Normalizes one live student/record's identity fields without inventing any. */
export function normalizeStudentRecord(record) {
  if (!record || typeof record !== 'object') return null;
  const id = cleanValue(record.id ?? record.student_id ?? record.roll_no ?? record.roll_number);
  const name = cleanValue(record.student_name ?? record.name);
  const normalized = {
    ...record,
    id,
    student_id: cleanValue(record.student_id ?? id),
    roll_no: cleanValue(record.roll_no ?? record.roll_number ?? id),
    name,
    student_name: name,
    programme: cleanValue(record.programme ?? record.program),
    student_class: cleanValue(record.student_class ?? record.class ?? record.class_name),
    class: cleanValue(record.student_class ?? record.class ?? record.class_name),
    work_department: cleanValue(record.work_department ?? record.workDepartment),
    department: cleanValue(record.department),
    email: cleanValue(record.email),
  };
  normalized.displayName = getStudentDisplayName(normalized);
  return normalized;
}

function normalizeStudents(liveData) {
  const students = asArray(liveData?.students)
    .map(normalizeStudentRecord)
    .filter(s => s && (s.id || s.name));
  if (students.length === 0 && liveData?.student) {
    const own = normalizeStudentRecord(liveData.student);
    if (own && (own.id || own.name)) students.push(own);
  }
  return students;
}

/**
 * Initial academic month: the current calendar month clamped to the
 * August 2026 – February 2027 term (e.g. December 2026 today).
 */
export function getCurrentAcademicMonth(now = new Date()) {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const termStart = new Date(2026, 7, 1); // August 2026
  const termEnd = new Date(2027, 1, 1); // February 2027
  const current = new Date(date.getFullYear(), date.getMonth(), 1);
  const clamped = current < termStart ? termStart : current > termEnd ? termEnd : current;
  const label = clamped.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return ACADEMIC_MONTHS.includes(label) ? label : ACADEMIC_MONTHS[0];
}

/**
 * Robust date parser for spreadsheet date headers
 * (e.g. '9/3/2026', '03/09/2026', '2026-09-03').
 */
export function parseDateString(str) {
  if (!str || typeof str !== 'string') return null;
  const parts = str.trim().split(/[/.-]/);
  if (parts.length === 3) {
    let year, month, day;
    if (parts[0].length === 4) {
      year = parseInt(parts[0], 10);
      month = parseInt(parts[1], 10) - 1;
      day = parseInt(parts[2], 10);
    } else if (parts[2].length === 4) {
      const p0 = parseInt(parts[0], 10);
      const p1 = parseInt(parts[1], 10);
      year = parseInt(parts[2], 10);
      if (p0 > 12) {
        day = p0;
        month = p1 - 1;
      } else {
        month = p0 - 1;
        day = p1;
      }
    }
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      const d = new Date(year, month, day, 23, 59, 59);
      // Reject rollover (9/31 -> 1 Oct): invalid sheet dates are null.
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day ? d : null;
    }
  }
  const fallback = new Date(str);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/** Checks if a date header is on or before the current day. */
export function isDateElapsedOrToday(dateStr) {
  const d = parseDateString(dateStr);
  if (!d) return false;
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  return d <= endOfToday;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Parse a live date value deterministically. ISO (2026-09-18) and textual
 * (18-Sep-2026) forms are unambiguous; legacy sheet M/D/YYYY values keep
 * the sheet convention (month first, unless the first part cannot be a
 * month). Returns a local Date at noon to avoid timezone day-shift.
 */
export function parseAttendanceDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const s = cleanValue(value);
  if (!s) return null;
  const textual = s.match(/^(\d{1,2})[-/\s]([a-zA-Z]{3,9})(?:[-/\s](\d{2,4}))?$/);
  if (textual) {
    const month = MONTH_SHORT.findIndex(m => m.toLowerCase() === textual[2].slice(0, 3).toLowerCase());
    if (month >= 0) {
      let year = textual[3] ? parseInt(textual[3], 10) : 2026;
      if (year < 100) year += 2000;
      return new Date(year, month, parseInt(textual[1], 10), 12);
    }
  }
  const textualFirst = s.match(/^([a-zA-Z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (textualFirst) {
    const month = MONTH_SHORT.findIndex(m => m.toLowerCase() === textualFirst[1].slice(0, 3).toLowerCase());
    if (month >= 0) return new Date(parseInt(textualFirst[3], 10), month, parseInt(textualFirst[2], 10), 12);
  }
  const iso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3], 12);
  const numeric = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (numeric) {
    const p1 = +numeric[1]; const p2 = +numeric[2];
    let year = +numeric[3]; if (year < 100) year += 2000;
    const [month, day] = p1 > 12 && p2 <= 12 ? [p2, p1] : [p1, p2];
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day, 12);
      return d.getMonth() === month - 1 && d.getDate() === day ? d : null;
    }
    return null;
  }
  const fallback = new Date(s);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/** Canonical ISO date key (YYYY-MM-DD) for any sheet/API date value. */
export function isoDateKey(value) {
  const d = parseAttendanceDate(value);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Indian unambiguous display date, e.g. 18 Sep 2026. Never M/D/YYYY. */
export function formatIndianDate(value) {
  const d = parseAttendanceDate(value);
  if (!d) return cleanValue(value);
  return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

/** Short Indian display date, e.g. 18 Sep (chart axes, matrix headers). */
export function formatIndianDateShort(value) {
  const d = parseAttendanceDate(value);
  if (!d) return cleanValue(value);
  return `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

/** Academic month label (e.g. September 2026) containing a date value. */
export function academicMonthLabelForDate(value) {
  const d = parseAttendanceDate(value);
  if (!d) return '';
  const label = d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return ACADEMIC_MONTHS.includes(label) ? label : '';
}

function firstDateValue(...values) {
  for (const v of values) if (parseAttendanceDate(v)) return cleanValue(v);
  return '';
}

/**
 * Freshness metadata, consumed defensively from backend fields when
 * present (freshness/meta/latest_record_date/...) and otherwise derived
 * from the newest record date actually returned. isStale when the
 * latest record is more than 7 days old.
 */
export function getDataFreshness(liveData, now = new Date()) {
  const empty = { latestRecordDate: '', latestRecordLabel: '', ageDays: null, isStale: false, latestMonthWithData: '' };
  if (!liveData || typeof liveData !== 'object') return empty;
  const fresh = (liveData.freshness && typeof liveData.freshness === 'object') ? liveData.freshness : {};
  const meta = (liveData.meta && typeof liveData.meta === 'object') ? liveData.meta : {};
  let latest = firstDateValue(
    fresh.latest_record_date, fresh.last_record_date, fresh.latest_date, fresh.data_as_of,
    meta.latest_record_date, meta.last_record_date, meta.latest_date, meta.data_as_of,
    liveData.latest_record_date, liveData.last_record_date, liveData.data_as_of, liveData.latest_date,
  );
  if (!latest) {
    const candidates = [];
    const collect = (rows) => {
      for (const r of asArray(rows)) {
        const v = r?.date_of_attendance ?? r?.date ?? r?.latest_date;
        if (parseAttendanceDate(v)) candidates.push(cleanValue(v));
      }
    };
    collect(liveData.all_submissions); collect(liveData.submissions);
    collect(liveData.daily_records); collect(liveData.records);
    for (const d of asArray(liveData.dates)) if (parseAttendanceDate(d)) candidates.push(cleanValue(d));
    candidates.sort((a, b) => parseAttendanceDate(b) - parseAttendanceDate(a));
    latest = candidates[0] || '';
  }
  const latestMonthWithData = cleanValue(
    fresh.latest_month_with_data ?? fresh.latest_month ?? meta.latest_month_with_data ??
    meta.latest_month ?? liveData.latest_month_with_data ?? liveData.latest_month,
  ) || academicMonthLabelForDate(latest);
  const parsed = parseAttendanceDate(latest);
  if (!parsed) return { ...empty, latestMonthWithData };
  const today = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const ageDays = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()) -
    new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())) / 86400000);
  const backendStale = fresh.is_stale ?? meta.is_stale ?? liveData.is_stale;
  return {
    latestRecordDate: latest,
    latestRecordLabel: formatIndianDate(latest),
    ageDays,
    isStale: typeof backendStale === 'boolean' ? backendStale : ageDays > 7,
    latestMonthWithData: ACADEMIC_MONTHS.includes(latestMonthWithData) ? latestMonthWithData : academicMonthLabelForDate(latest),
  };
}

/** Even-step chart ticks: 900 -> 0..1000 by 200; 1500 -> 0..1500 by 250. */
export function getChartTicks(maxValue, maxTicks = 7) {
  const max = Math.max(0, Number(maxValue) || 0);
  const steps = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];
  const step = steps.find(s => Math.ceil(max / s) + 1 <= maxTicks) || 10000;
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { ticks, step, max: top };
}

/**
 * Map any backend AI status to VERIFIED / PENDING / REJECTED.
 * Negative forms are checked first so NOT_VERIFIED / UNVERIFIED /
 * INVALID can never be read as verified.
 */
export function normalizeAiStatus(rawStatus) {
  const raw = String(rawStatus || '').toUpperCase().replace(/[\s-]+/g, '_');
  if (!raw) return 'PENDING';
  if (/(NOT_VERIFIED|UNVERIFIED|PENDING|REVIEW|PROCESSING|QUEUED|UNKNOWN|NO_RESULT)/.test(raw)) return 'PENDING';
  if (/(INVALID|REJECT|FLAG|FAIL|ERROR|DENIED|MISMATCH)/.test(raw)) return 'REJECTED';
  if (/(VERIFIED|VALID|APPROVED|SUCCESS|ACCEPTED|PASS)/.test(raw)) return 'VERIFIED';
  return 'PENDING';
}

function emptyRecentData() {
  return {
    date: '',
    latest_date: '',
    availableDates: [],
    records: [],
    submissions: [],
    all_submissions: [],
    department_options: [],
    students: [],
    total_submissions: 0,
    filtered_total: 0,
    unfiltered_total: 0,
    freshness: getDataFreshness(null),
    summary: {
      totalSubmissions: 0,
      totalStudents: 0,
      presentCount: 0,
      verifiedCount: 0,
      pendingCount: 0,
      rejectedCount: 0,
      absentCount: 0,
      attendanceRate: 0,
    },
  };
}

/**
 * Tab 1 (Recent Submissions) from live API data only.
 *
 * `all_submissions` (every session) is the source for the session-date list
 * and the department options; the visible records are filtered locally to
 * the selected date, so changing the date needs no refetch. With no live
 * data this returns empty structures — never a static fallback.
 */
export function getRecentAttendanceData(liveData = null, targetDate = null) {
  if (!liveData || typeof liveData !== 'object') return emptyRecentData();

  let allSubmissions = [];
  if (Array.isArray(liveData.all_submissions)) {
    allSubmissions = liveData.all_submissions;
  } else if (Array.isArray(liveData.submissions)) {
    allSubmissions = liveData.submissions;
  } else if (Array.isArray(liveData.records)) {
    allSubmissions = liveData.records.filter(
      r => r && (r.submission_time || r.timestamp || r.ai_status || r.date_of_attendance)
    );
  }

  // Group by canonical ISO key so raw sheet M/D/YYYY and API ISO
  // values for the same day can never split into two sessions.
  const dateCounts = new Map();
  for (const sub of allSubmissions) {
    const d = isoDateKey(sub?.date_of_attendance ?? sub?.date);
    if (d) dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
  }
  for (const d of asArray(liveData.dates)) {
    const date = isoDateKey(d);
    if (date && !dateCounts.has(date)) dateCounts.set(date, 0);
  }

  const availableDates = Array.from(dateCounts.entries())
    .map(([date, count]) => {
      const parsed = parseDateString(date);
      const now = new Date();
      const isToday = parsed &&
        parsed.getFullYear() === now.getFullYear() &&
        parsed.getMonth() === now.getMonth() &&
        parsed.getDate() === now.getDate();
      return {
        date,
        label: `${formatIndianDate(date)} (${isToday ? 'Today • ' : ''}${count} Submitted)`,
        isCompleted: true,
        presentCount: count,
        count,
      };
    })
    .sort((a, b) => (parseDateString(b.date)?.getTime() || 0) - (parseDateString(a.date)?.getTime() || 0));

  const latestDate = isoDateKey(liveData.latest_date) || availableDates[0]?.date || '';
  const resolvedDate = isoDateKey(targetDate) || latestDate;

  const records = allSubmissions
    .filter(sub => isoDateKey(sub?.date_of_attendance ?? sub?.date) === resolvedDate)
    .map((sub, idx) => {
      const student = normalizeStudentRecord(sub) || {};
      return {
        ...sub,
        ...student,
        id: cleanValue(sub.id) || student.id || String(idx + 1),
        submission_time: cleanValue(sub.submission_time ?? sub.timestamp),
        proof_url: sub.proof_url || sub.image_url || sub.image_link || null,
        image_link: sub.proof_url || sub.image_url || sub.image_link || null,
        ai_status: normalizeAiStatus(sub.ai_status ?? sub.ai_verification_status ?? sub.verification_status),
        ai_status_raw: cleanValue(sub.ai_status ?? sub.ai_verification_status ?? sub.verification_status),
        ai_explanation: cleanValue(sub.ai_explanation ?? sub.ai_reason),
        status: cleanValue(sub.status ?? sub.attendance_status),
        date: cleanValue(sub.date_of_attendance ?? sub.date) || resolvedDate,
        date_of_attendance: cleanValue(sub.date_of_attendance ?? sub.date) || resolvedDate,
      };
    });

  const verifiedCount = records.filter(r => r.ai_status === 'VERIFIED').length;
  const pendingCount = records.filter(r => r.ai_status === 'PENDING').length;
  const rejectedCount = records.filter(r => r.ai_status === 'REJECTED').length;

  return {
    date: resolvedDate,
    latest_date: latestDate,
    availableDates,
    records,
    submissions: records,
    all_submissions: allSubmissions,
    // Options come from the complete live dataset (backend options +
    // all_submissions), not only the selected date's records.
    department_options: getDepartmentOptions(liveData),
    students: normalizeStudents(liveData),
    total_submissions: records.length,
    // Scope for KPI labelling: unfiltered = every submission on the
    // selected date; the UI labels its filtered count against this.
    unfiltered_total: Number(liveData.unfiltered_total ?? liveData.total_count ?? records.length) || records.length,
    filtered_total: Number(liveData.filtered_total ?? records.length) || records.length,
    server_filtered: Boolean(liveData.server_filtered ?? liveData.filtered ?? liveData.meta?.filtered),
    freshness: getDataFreshness(liveData),
    summary: {
      totalSubmissions: records.length,
      totalStudents: records.length,
      presentCount: verifiedCount,
      verifiedCount,
      pendingCount,
      rejectedCount,
      absentCount: 0,
      attendanceRate: records.length > 0 ? Math.round((verifiedCount / records.length) * 100) : 0,
    },
  };
}

function formatRupees(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toFixed(2)}` : '₹0.00';
}

function normalizeMonthlyBreakdown(liveData) {
  const rows = asArray(liveData?.monthlyBreakdown ?? liveData?.monthly_breakdown);
  return rows.map(row => {
    const payout = row.payout ?? row.numeric_payout ?? row.estimated_monthly_stipend ?? row.estimated_stipend;
    return {
      ...row,
      month: cleanValue(row.month),
      daysPresent: Number(row.daysPresent ?? row.days_present ?? row.present_days ?? row.valid_present_sessions ?? 0) || 0,
      workingDaysToDate: Number(row.workingDaysToDate ?? row.working_days_to_date ?? row.eligible_sessions ?? 0) || 0,
      totalDays: Number(row.totalDays ?? row.total_days ?? row.total_calendar_days ?? 0) || 0,
      attendanceRate: Number(row.attendanceRate ?? row.attendance_rate ?? row.rate ?? 0) || 0,
      status: cleanValue(row.status),
      payout: payout ?? 0,
      formattedPayout: cleanValue(row.formattedPayout ?? row.formatted_payout ?? row.formatted_stipend) ||
        (payout !== undefined && payout !== null && payout !== '' ? formatRupees(payout) : '₹0.00'),
    };
  }).filter(row => row.month);
}

function emptyPortalData(studentId, selectedMonth, liveData) {
  const students = normalizeStudents(liveData);
  const student = students.find(s => s.id === cleanValue(studentId)) || students[0] || null;
  return {
    student,
    students,
    month: cleanValue(liveData?.month) || cleanValue(selectedMonth),
    totalDays: 0,
    workingDaysToDate: 0,
    daysPresent: 0,
    daysAbsent: 0,
    holidayCount: 0,
    attendanceRate: 0,
    sessionHours: 0,
    dailyRate: 0,
    estimatedPay: '₹0.00',
    numericEstimatedPay: 0,
    status: '',
    ledgerRows: [],
    cumulativeData: [],
    monthlyBreakdown: normalizeMonthlyBreakdown(liveData),
    monthly_breakdown: normalizeMonthlyBreakdown(liveData),
    summary: null,
    daily_records: [],
    department_options: getDepartmentOptions(liveData),
    freshness: getDataFreshness(liveData),
    verifiedPresentDays: 0,
    noRecordDays: 0,
    totalTermEarnings: '₹0.00',
  };
}

/**
 * Tab 2 (Student Portal) from the live backend response for the selected
 * student and month only. An empty live month stays empty; no ledger,
 * breakdown, or payout is fabricated for other months.
 */
export function getStudentPortalData(liveData = null, studentId = '', selectedMonth = '') {
  if (!liveData || typeof liveData !== 'object' ||
      !liveData.summary || !Array.isArray(liveData.daily_records)) {
    return emptyPortalData(studentId, selectedMonth, liveData);
  }

  const summary = liveData.summary;
  const students = normalizeStudents(liveData);
  const student = normalizeStudentRecord(liveData.student) ||
    students.find(s => s.id === cleanValue(studentId)) ||
    students[0] || null;

  // Honesty rule: a day is Present (Valid) only when the backend
  // returned evidence for it — a proof link, a submission/record id, an
  // explicit has_record flag, or a verified AI status. A bare PRESENT
  // label with no record/proof is shown as "No record" and earns no
  // stipend, however the summary totals describe it.
  const ledgerRows = liveData.daily_records.map(r => {
    const aiStatus = normalizeAiStatus(
      r.submission?.ai_status ?? r.ai_status ?? r.ai_verification_status ?? r.verification_status);
    const attendanceStatus = cleanValue(r.attendance_status ?? r.status).toUpperCase();
    const proofUrl = r.proof_url || r.image_url || r.image_link ||
      r.submission?.proof_url || r.submission?.image_url || r.submission?.image_link || null;
    const hasRecord = Boolean(
      proofUrl || r.submission || r.submission_id || r.record_id ||
      r.has_record === true || r.has_submission === true || r.has_proof === true ||
      cleanValue(r.submission_time ?? r.timestamp)
    );
    const claimedPresent = attendanceStatus === 'PRESENT' || attendanceStatus === 'P' ||
      attendanceStatus === 'VALID_PRESENT' || attendanceStatus === 'PRESENT_VALID';
    const isHoliday = attendanceStatus === 'HOLIDAY' || attendanceStatus === 'H';
    const isVerifiedPresent = claimedPresent && hasRecord &&
      (Boolean(r.is_valid_attendance) || aiStatus === 'VERIFIED' || Number(r.stipend_credit) > 0);
    const status = isHoliday ? 'Holiday'
      : isVerifiedPresent ? 'Present'
      : claimedPresent && hasRecord ? 'Present'
      : claimedPresent ? 'No record'
      : (attendanceStatus === 'ABSENT' || attendanceStatus === 'A') && hasRecord ? 'Absent'
      : 'No record';
    return {
      ...r,
      date: cleanValue(r.date ?? r.date_of_attendance),
      date_label: formatIndianDate(r.date ?? r.date_of_attendance),
      programme: cleanValue(r.programme ?? r.program ?? student?.programme),
      student_class: cleanValue(r.student_class ?? r.class ?? r.class_name ?? student?.student_class),
      class: cleanValue(r.student_class ?? r.class ?? r.class_name ?? student?.student_class),
      work_department: cleanValue(r.work_department ?? r.workDepartment ?? student?.work_department),
      department: cleanValue(r.department ?? student?.department),
      email: cleanValue(r.email ?? student?.email),
      status,
      has_record: hasRecord,
      is_verified_present: isVerifiedPresent,
      ai_status: aiStatus,
      validity: isVerifiedPresent ? 'valid'
        : (hasRecord && aiStatus === 'REJECTED' ? 'invalid' : ''),
      explanation: cleanValue(r.explanation) ||
        (status === 'No record' ? 'No record/proof returned for this day.' : ''),
      image_link: proofUrl,
      proof_url: proofUrl,
      is_valid_attendance: isVerifiedPresent,
      // No stipend credit is ever shown for a day without verified proof.
      stipend_credit: isVerifiedPresent ? (r.stipend_credit ?? null) : null,
      submission: r.submission || null,
    };
  });

  const verifiedPresentDays = ledgerRows.filter(r => r.is_verified_present).length;
  const dailyRate = Number(summary.rate_per_session ?? summary.daily_rate ?? 0) || 0;
  // Backend may state its verified basis explicitly; only then is its
  // summary trusted beyond the ledger rows returned. Otherwise present
  // days and stipend are capped at the verified days actually returned.
  const explicitVerifiedDays = summary.verified_present_sessions ?? summary.verified_present_days ??
    summary.verified_days_present ?? liveData.verified_present_sessions;
  const summaryDaysPresent = Number(summary.valid_present_sessions ?? summary.present_days ?? 0) || 0;
  const daysPresent = explicitVerifiedDays !== undefined && explicitVerifiedDays !== null
    ? Math.max(0, Number(explicitVerifiedDays) || 0)
    : Math.min(summaryDaysPresent, verifiedPresentDays);
  const explicitVerifiedStipend = summary.verified_stipend ?? summary.verified_monthly_stipend ??
    liveData.verified_stipend;
  const summaryStipend = Number(summary.estimated_monthly_stipend ?? summary.estimated_stipend ?? 0) || 0;
  let numericEstimatedPay;
  if (explicitVerifiedStipend !== undefined && explicitVerifiedStipend !== null) {
    numericEstimatedPay = Math.max(0, Number(explicitVerifiedStipend) || 0);
  } else if (dailyRate > 0) {
    numericEstimatedPay = Math.min(summaryStipend || daysPresent * dailyRate, daysPresent * dailyRate);
  } else if (summaryDaysPresent > 0) {
    numericEstimatedPay = summaryStipend * (daysPresent / summaryDaysPresent);
  } else {
    numericEstimatedPay = 0;
  }
  if (daysPresent === 0) numericEstimatedPay = 0;
  const formattedPay = formatRupees(numericEstimatedPay);

  const selectedMonthLabel = cleanValue(liveData.month) || cleanValue(selectedMonth);
  const monthlyBreakdown = normalizeMonthlyBreakdown(liveData).map(row => {
    // Cap the selected month's breakdown row to the same verified basis;
    // other months keep the backend's returned figures.
    if (row.month !== selectedMonthLabel || explicitVerifiedDays !== undefined && explicitVerifiedDays !== null) return row;
    if (row.daysPresent <= daysPresent && Number(String(row.payout).replace(/[^0-9.-]/g, '')) <= numericEstimatedPay) return row;
    return {
      ...row,
      daysPresent,
      payout: numericEstimatedPay,
      formattedPayout: formattedPay,
    };
  });
  const breakdownTotal = monthlyBreakdown.reduce(
    (sum, row) => sum + (Number(String(row.payout).replace(/[^0-9.-]/g, '')) || 0), 0
  );

  // Cumulative curve is rebuilt from verified days only, so it can never
  // climb on a day with no record/proof.
  const perDayCredit = dailyRate > 0 ? dailyRate
    : (daysPresent > 0 ? numericEstimatedPay / daysPresent : 0);
  let running = 0;
  const cumulativeData = ledgerRows
    .filter(r => r.is_verified_present)
    .slice()
    .sort((a, b) => (parseAttendanceDate(a.date) || 0) - (parseAttendanceDate(b.date) || 0))
    .map(r => {
      running += Number(r.stipend_credit) > 0 ? Number(r.stipend_credit) : perDayCredit;
      return { date: r.date, date_label: r.date_label, cumulativePay: Math.min(running, numericEstimatedPay || running), status: r.status };
    });

  return {
    student,
    students,
    month: selectedMonthLabel,
    totalDays: Number(summary.total_calendar_days ?? 0) || 0,
    workingDaysToDate: Number(summary.eligible_sessions ?? 0) || 0,
    daysPresent,
    verifiedPresentDays,
    daysAbsent: Number(summary.absent_sessions ?? 0) || 0,
    noRecordDays: ledgerRows.filter(r => r.status === 'No record').length,
    holidayCount: Number(summary.holiday_sessions ?? 0) || 0,
    attendanceRate: Number(summary.attendance_rate ?? 0) || 0,
    sessionHours: Number(summary.session_hours ?? 0) || 0,
    dailyRate,
    estimatedPay: formattedPay,
    numericEstimatedPay,
    status: cleanValue(summary.standing ?? summary.status),
    ledgerRows,
    cumulativeData,
    monthlyBreakdown,
    monthly_breakdown: monthlyBreakdown,
    summary,
    daily_records: liveData.daily_records,
    department_options: getDepartmentOptions(liveData),
    freshness: getDataFreshness(liveData),
    totalTermEarnings: monthlyBreakdown.length > 0 ? formatRupees(breakdownTotal) : formattedPay,
  };
}

/**
 * Status for one matrix cell, tolerant of date-key format differences
 * between the dates list and each student's history map (M/D/YYYY vs
 * ISO vs 18-Sep-2026). Returns '' when the backend returned no entry
 * for that day — callers must show No record, never invent Absent.
 */
export function getMatrixCellStatus(record, dateStr) {
  const history = record?.daily_status || record?.history || {};
  if (!history || typeof history !== 'object') return '';
  if (history[dateStr] !== undefined) return cleanValue(history[dateStr]);
  const target = parseAttendanceDate(dateStr);
  if (!target) return '';
  for (const [key, value] of Object.entries(history)) {
    const parsed = parseAttendanceDate(key);
    if (parsed && parsed.getFullYear() === target.getFullYear() &&
        parsed.getMonth() === target.getMonth() && parsed.getDate() === target.getDate()) {
      return cleanValue(value);
    }
  }
  return '';
}

/**
 * Filter matrix/recent records without ever hiding backend-returned
 * rows through a stale or mismatched client filter: a department
 * selection that is not among the current options is treated as 'all',
 * and rows the backend already filtered server-side are trusted.
 */
export function filterAttendanceRecords(records, { department = 'all', search = '', status = 'all', departmentOptions = [], serverFiltered = false } = {}) {
  const rows = asArray(records);
  const deptKnown = !department || canonicalAttendanceKey(department) === 'ALL' ||
    asArray(departmentOptions).some(o => canonicalAttendanceKey(o) === canonicalAttendanceKey(department));
  const effectiveDepartment = deptKnown ? department : 'all';
  const filtered = rows.filter(r => {
    if (!recordMatchesDepartment(r, effectiveDepartment)) return false;
    if (status && status !== 'all' &&
        normalizeAiStatus(r.ai_status) !== normalizeAiStatus(status)) return false;
    return recordMatchesSearch(r, search);
  });
  if (serverFiltered && filtered.length === 0 && rows.length > 0) {
    return { filtered: rows, effectiveDepartment, trustedServerFilter: true };
  }
  return { filtered, effectiveDepartment, trustedServerFilter: false };
}

/**
 * Tab 3 (Attendance Matrix) from the live backend response for the selected
 * month only. Payout figures are passed through from the backend; this
 * module never multiplies present days by an assumed rate.
 */
export function getTestMatrixData(liveData = null, targetMonth = '') {
  const rawRecords = Array.isArray(liveData?.records) ? liveData.records
    : Array.isArray(liveData?.matrix) ? liveData.matrix
    : Array.isArray(liveData?.students_matrix) ? liveData.students_matrix
    : Array.isArray(liveData?.students) && liveData.students.some(st => st && (st.daily_status || st.history))
      ? liveData.students
      : null;
  if (!liveData || typeof liveData !== 'object' || !rawRecords) {
    return {
      month: cleanValue(liveData?.month) || cleanValue(targetMonth),
      dates: asArray(liveData?.dates).map(cleanValue).filter(Boolean),
      activeElapsed: [],
      elapsed_dates: [],
      records: [],
      department_options: getDepartmentOptions(liveData),
      students: normalizeStudents(liveData),
      filtered_total: 0,
      unfiltered_total: 0,
      server_filtered: false,
      freshness: getDataFreshness(liveData),
      analytics: {
        overall_class_average: 0,
        student_primary_department: null,
        department_breakdown: [],
      },
    };
  }

  const records = rawRecords.map(r => {
    const flat = (r && typeof r.student === 'object' && r.student) ? { ...r.student, ...r } : r;
    const student = normalizeStudentRecord(flat) || {};
    const numericPayout = flat.numeric_payout ?? flat.payout_amount ?? flat.estimated_monthly_stipend;
    return {
      ...flat,
      ...student,
      attendance_rate: Number(flat.attendance_rate ?? 0) || 0,
      present_days: Number(flat.present_days ?? flat.days_present ?? 0) || 0,
      payout: cleanValue(flat.formatted_payout ?? flat.payout) ||
        (numericPayout !== undefined && numericPayout !== null ? formatRupees(numericPayout) : ''),
      numeric_payout: numericPayout !== undefined && numericPayout !== null
        ? Number(numericPayout) || 0
        : null,
      history: flat.daily_status || flat.history || {},
      daily_status: flat.daily_status || flat.history || {},
    };
  });

  let analytics = liveData.analytics;
  if (!analytics || typeof analytics !== 'object') {
    // Derived from the live records only — no assumed roster or rates.
    const overallClassAverage = records.length > 0
      ? Math.round(records.reduce((sum, r) => sum + r.attendance_rate, 0) / records.length)
      : 0;
    const deptMap = new Map();
    for (const r of records) {
      const dept = r.work_department || r.department || r.student_class || r.programme;
      if (!dept) continue;
      if (!deptMap.has(dept)) deptMap.set(dept, { department: dept, count: 0, totalRate: 0, totalPresent: 0 });
      const entry = deptMap.get(dept);
      entry.count++;
      entry.totalRate += r.attendance_rate;
      entry.totalPresent += r.present_days;
    }
    analytics = {
      overall_class_average: overallClassAverage,
      student_primary_department: null,
      department_breakdown: Array.from(deptMap.values()).map(d => ({
        department: d.department,
        student_count: d.count,
        average_attendance_rate: d.count > 0 ? Math.round(d.totalRate / d.count) : 0,
        total_present_sessions: d.totalPresent,
      })).sort((a, b) => b.average_attendance_rate - a.average_attendance_rate),
    };
  }

  // Collapse duplicate taxonomy rows (Comers/Commerce, Math/Maths...)
  // into one canonical group with a student-weighted average.
  if (Array.isArray(analytics.department_breakdown)) {
    const groups = new Map();
    for (const item of analytics.department_breakdown) {
      const label = canonicalDepartmentLabel(item.department ?? item.name ?? '');
      if (!label) continue;
      const key = canonicalAttendanceKey(label);
      const count = Number(item.student_count ?? item.count ?? 0) || 0;
      const rate = Number(item.average_attendance_rate ?? item.attendance_rate ?? 0) || 0;
      const present = Number(item.total_present_sessions ?? item.present_sessions ?? 0) || 0;
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, { ...item, department: label, student_count: count, average_attendance_rate: rate, total_present_sessions: present, _rateWeight: rate * Math.max(count, 1), _weight: Math.max(count, 1) });
      } else {
        existing.student_count += count;
        existing.total_present_sessions += present;
        existing._rateWeight += rate * Math.max(count, 1);
        existing._weight += Math.max(count, 1);
        existing.average_attendance_rate = Math.round(existing._rateWeight / existing._weight);
      }
    }
    analytics = {
      ...analytics,
      department_breakdown: Array.from(groups.values()).map(({ _rateWeight, _weight, ...rest }) => rest),
    };
  }

  const dates = Array.from(new Set(asArray(liveData.dates).map(isoDateKey).filter(Boolean))).sort();
  const activeElapsed = Array.from(new Set(asArray(liveData.elapsed_dates ?? liveData.active_elapsed)
    .map(isoDateKey).filter(Boolean))).sort();
  const resolvedElapsed = activeElapsed.length > 0 ? activeElapsed : dates.filter(isDateElapsedOrToday);

  return {
    month: cleanValue(liveData.month) || cleanValue(targetMonth),
    dates,
    activeElapsed: resolvedElapsed,
    elapsed_dates: resolvedElapsed,
    records,
    department_options: getDepartmentOptions(liveData),
    students: normalizeStudents(liveData),
    filtered_total: Number(liveData.filtered_total ?? liveData.totals?.filtered ?? records.length) || records.length,
    unfiltered_total: Number(liveData.unfiltered_total ?? liveData.totals?.total ?? liveData.total_students ?? records.length) || records.length,
    server_filtered: Boolean(liveData.server_filtered ?? liveData.filtered ?? liveData.meta?.filtered),
    freshness: getDataFreshness(liveData),
    analytics,
  };
}
