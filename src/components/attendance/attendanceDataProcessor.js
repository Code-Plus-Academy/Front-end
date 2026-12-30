/**
 * Attendance data processor — live API data only.
 *
 * There is deliberately no bundled roster, canonical sheet snapshot, static
 * date list, or fallback attendance/payout calculation in this module. When
 * the backend returns no live data (or has not responded yet), every
 * processor returns empty structures so the UI shows an honest empty state
 * instead of fabricated August/September records.
 */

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
    if (value && !values.some(v => normalizeAttendanceValue(v) === normalizeAttendanceValue(value))) {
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
    const label = optionLabel(raw);
    const key = normalizeAttendanceValue(label);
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
  const selected = normalizeAttendanceValue(selectedDepartment);
  if (!selected || selected === 'ALL') return true;
  return getRecordDepartmentValues(record)
    .some(value => normalizeAttendanceValue(value) === selected);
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
  const haystack = SEARCH_FIELDS
    .map(field => cleanValue(record[field]).toLowerCase())
    .filter(Boolean)
    .join(' ');
  return terms.every(term => haystack.includes(term));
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
  const label = clamped.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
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
      return new Date(year, month, day, 23, 59, 59);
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

function normalizeAiStatus(rawStatus) {
  const raw = String(rawStatus || '').toUpperCase();
  if (raw.includes('VERIF') || raw === 'VALID' || raw === 'APPROVED' || raw === 'SUCCESS') return 'VERIFIED';
  if (raw.includes('FLAG') || raw.includes('REJECT') || raw.includes('INVALID') || raw.includes('FAIL') || raw.includes('ERR')) return 'REJECTED';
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

  const dateCounts = new Map();
  for (const sub of allSubmissions) {
    const d = cleanValue(sub?.date_of_attendance ?? sub?.date);
    if (d) dateCounts.set(d, (dateCounts.get(d) || 0) + 1);
  }
  for (const d of asArray(liveData.dates)) {
    const date = cleanValue(d);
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
        label: `${date} (${isToday ? 'Today • ' : ''}${count} Submitted)`,
        isCompleted: true,
        presentCount: count,
        count,
      };
    })
    .sort((a, b) => (parseDateString(b.date)?.getTime() || 0) - (parseDateString(a.date)?.getTime() || 0));

  const latestDate = cleanValue(liveData.latest_date) || availableDates[0]?.date || '';
  const resolvedDate = cleanValue(targetDate) || latestDate;

  const records = allSubmissions
    .filter(sub => cleanValue(sub?.date_of_attendance ?? sub?.date) === resolvedDate)
    .map((sub, idx) => {
      const student = normalizeStudentRecord(sub) || {};
      return {
        ...sub,
        ...student,
        id: cleanValue(sub.id) || student.id || String(idx + 1),
        submission_time: cleanValue(sub.submission_time ?? sub.timestamp),
        proof_url: sub.proof_url || sub.image_url || sub.image_link || null,
        image_link: sub.proof_url || sub.image_url || sub.image_link || null,
        ai_status: normalizeAiStatus(sub.ai_status),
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

  const ledgerRows = liveData.daily_records.map(r => {
    const aiStatus = normalizeAiStatus(r.submission?.ai_status ?? r.ai_status);
    const attendanceStatus = cleanValue(r.attendance_status ?? r.status).toUpperCase();
    return {
      ...r,
      date: cleanValue(r.date ?? r.date_of_attendance),
      programme: cleanValue(r.programme ?? r.program ?? student?.programme),
      student_class: cleanValue(r.student_class ?? r.class ?? r.class_name ?? student?.student_class),
      class: cleanValue(r.student_class ?? r.class ?? r.class_name ?? student?.student_class),
      work_department: cleanValue(r.work_department ?? r.workDepartment ?? student?.work_department),
      department: cleanValue(r.department ?? student?.department),
      email: cleanValue(r.email ?? student?.email),
      status: attendanceStatus === 'PRESENT' || attendanceStatus === 'P'
        ? 'Present'
        : (attendanceStatus === 'HOLIDAY' || attendanceStatus === 'H' ? 'Holiday' : 'Absent'),
      validity: r.is_valid_attendance
        ? 'valid'
        : (aiStatus === 'REJECTED' ? 'invalid' : ''),
      explanation: cleanValue(r.explanation),
      image_link: r.proof_url || r.image_url || r.image_link || r.submission?.proof_url || null,
      proof_url: r.proof_url || r.image_url || r.image_link || r.submission?.proof_url || null,
      is_valid_attendance: Boolean(r.is_valid_attendance),
      stipend_credit: r.stipend_credit ?? null,
      submission: r.submission || null,
    };
  });

  const monthlyBreakdown = normalizeMonthlyBreakdown(liveData);
  const numericEstimatedPay = Number(summary.estimated_monthly_stipend ?? summary.estimated_stipend ?? 0) || 0;
  const formattedPay = cleanValue(summary.formatted_stipend) || formatRupees(numericEstimatedPay);
  const breakdownTotal = monthlyBreakdown.reduce(
    (sum, row) => sum + (Number(String(row.payout).replace(/[^0-9.-]/g, '')) || 0), 0
  );

  return {
    student,
    students,
    month: cleanValue(liveData.month) || cleanValue(selectedMonth),
    totalDays: Number(summary.total_calendar_days ?? 0) || 0,
    workingDaysToDate: Number(summary.eligible_sessions ?? 0) || 0,
    daysPresent: Number(summary.valid_present_sessions ?? summary.present_days ?? 0) || 0,
    daysAbsent: Number(summary.absent_sessions ?? 0) || 0,
    holidayCount: Number(summary.holiday_sessions ?? 0) || 0,
    attendanceRate: Number(summary.attendance_rate ?? 0) || 0,
    sessionHours: Number(summary.session_hours ?? 0) || 0,
    dailyRate: Number(summary.rate_per_session ?? summary.daily_rate ?? 0) || 0,
    estimatedPay: formattedPay,
    numericEstimatedPay,
    status: cleanValue(summary.standing ?? summary.status),
    ledgerRows,
    cumulativeData: asArray(liveData.cumulative_income ?? liveData.cumulativeData),
    monthlyBreakdown,
    monthly_breakdown: monthlyBreakdown,
    summary,
    daily_records: liveData.daily_records,
    department_options: getDepartmentOptions(liveData),
    totalTermEarnings: cleanValue(liveData.total_term_earnings ?? summary.total_term_earnings) ||
      (monthlyBreakdown.length > 0 ? formatRupees(breakdownTotal) : formattedPay),
  };
}

/**
 * Tab 3 (Attendance Matrix) from the live backend response for the selected
 * month only. Payout figures are passed through from the backend; this
 * module never multiplies present days by an assumed rate.
 */
export function getTestMatrixData(liveData = null, targetMonth = '') {
  if (!liveData || typeof liveData !== 'object' || !Array.isArray(liveData.records)) {
    return {
      month: cleanValue(liveData?.month) || cleanValue(targetMonth),
      dates: asArray(liveData?.dates).map(cleanValue).filter(Boolean),
      activeElapsed: [],
      elapsed_dates: [],
      records: [],
      department_options: getDepartmentOptions(liveData),
      students: normalizeStudents(liveData),
      analytics: {
        overall_class_average: 0,
        student_primary_department: null,
        department_breakdown: [],
      },
    };
  }

  const records = liveData.records.map(r => {
    const student = normalizeStudentRecord(r) || {};
    const numericPayout = r.numeric_payout ?? r.payout_amount ?? r.estimated_monthly_stipend;
    return {
      ...r,
      ...student,
      attendance_rate: Number(r.attendance_rate ?? 0) || 0,
      present_days: Number(r.present_days ?? r.days_present ?? 0) || 0,
      payout: cleanValue(r.formatted_payout ?? r.payout) ||
        (numericPayout !== undefined && numericPayout !== null ? formatRupees(numericPayout) : ''),
      numeric_payout: numericPayout !== undefined && numericPayout !== null
        ? Number(numericPayout) || 0
        : null,
      history: r.daily_status || r.history || {},
      daily_status: r.daily_status || r.history || {},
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

  const dates = asArray(liveData.dates).map(cleanValue).filter(Boolean);
  const activeElapsed = asArray(liveData.elapsed_dates ?? liveData.active_elapsed)
    .map(cleanValue).filter(Boolean);
  const resolvedElapsed = activeElapsed.length > 0 ? activeElapsed : dates.filter(isDateElapsedOrToday);

  return {
    month: cleanValue(liveData.month) || cleanValue(targetMonth),
    dates,
    activeElapsed: resolvedElapsed,
    elapsed_dates: resolvedElapsed,
    records,
    department_options: getDepartmentOptions(liveData),
    students: normalizeStudents(liveData),
    analytics,
  };
}
