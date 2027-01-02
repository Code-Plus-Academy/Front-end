import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  dedupeDepartmentOptions,
  recordMatchesDepartment,
  filterAttendanceRecords,
  getMatrixCellStatus,
  getDataFreshness,
  formatIndianDate,
  formatIndianDateShort,
  getChartTicks,
  normalizeAiStatus,
  getStudentPortalData,
  getTestMatrixData,
  getRecentAttendanceData,
  isoDateKey,
  parseAttendanceDate,
} from '../src/components/attendance/attendanceDataProcessor.js';

const dashboard = readFileSync(
  new URL('../src/components/attendance/AttendanceDashboard.jsx', import.meta.url), 'utf8');

test('portal never invents Present (Valid) or stipend without record/proof', () => {
  const live = {
    month: 'December 2026',
    student: { id: '41', student_name: 'A Student', programme: 'SDO' },
    students: [{ id: '41', student_name: 'A Student', programme: 'SDO' }],
    summary: {
      total_calendar_days: 31, eligible_sessions: 10, valid_present_sessions: 10,
      absent_sessions: 0, holiday_sessions: 0, attendance_rate: 100,
      session_hours: 40, rate_per_session: 65,
      estimated_monthly_stipend: 650, formatted_stipend: '₹650.00',
    },
    daily_records: [
      // Bare PRESENT label, no proof/submission/record: invented day.
      { date: '12/1/2026', attendance_status: 'PRESENT', is_valid_attendance: true },
      { date: '12/2/2026', attendance_status: 'PRESENT', is_valid_attendance: true, ai_status: 'VERIFIED' },
      // Real verified day with proof.
      {
        date: '12/3/2026', attendance_status: 'PRESENT', is_valid_attendance: true,
        ai_status: 'VERIFIED', proof_url: 'https://example.com/proof',
      },
      { date: '12/4/2026', attendance_status: 'ABSENT' },
    ],
    monthly_breakdown: [{
      month: 'December 2026', daysPresent: 10, workingDaysToDate: 10,
      attendanceRate: 100, status: 'In Progress', payout: 650, formattedPayout: '₹650.00',
    }],
  };
  const portal = getStudentPortalData(live, '41', 'December 2026');
  assert.deepEqual(portal.ledgerRows.map(r => r.status),
    ['No record', 'No record', 'Present', 'No record']);
  assert.equal(portal.ledgerRows[0].validity, '');
  assert.equal(portal.ledgerRows[0].stipend_credit, null);
  assert.equal(portal.ledgerRows[2].validity, 'valid');
  // Stipend only from the one verified present day returned.
  assert.equal(portal.daysPresent, 1);
  assert.equal(portal.verifiedPresentDays, 1);
  assert.equal(portal.numericEstimatedPay, 65);
  assert.equal(portal.estimatedPay, '₹65.00');
  assert.equal(portal.monthlyBreakdown[0].daysPresent, 1);
  assert.equal(portal.monthlyBreakdown[0].formattedPayout, '₹65.00');
  assert.equal(portal.cumulativeData.length, 1);
  assert.equal(portal.cumulativeData[0].cumulativePay, 65);
});

test('portal trusts an explicitly verified backend basis', () => {
  const live = {
    month: 'September 2026',
    students: [{ id: '41', student_name: 'A Student' }],
    summary: {
      valid_present_sessions: 8, verified_present_sessions: 8,
      rate_per_session: 65, estimated_monthly_stipend: 520, verified_stipend: 520,
    },
    daily_records: [{
      date: '2026-09-18', attendance_status: 'PRESENT',
      is_valid_attendance: true, proof_url: 'https://example.com/p',
    }],
  };
  const portal = getStudentPortalData(live, '41', 'September 2026');
  assert.equal(portal.daysPresent, 8);
  assert.equal(portal.numericEstimatedPay, 520);
});

test('department options dedupe canonical taxonomy variants', () => {
  assert.deepEqual(
    dedupeDepartmentOptions(['Comers', 'Commerce', 'COMMERCE', 'Economic', 'economics', 'Math', 'MATHS', 'SDO', 'sdo', ' Library ', 'library']),
    ['Commerce', 'Economics', 'Mathematics', 'SDO', 'Library']);
  assert.equal(recordMatchesDepartment({ work_department: 'Comers' }, 'Commerce'), true);
  assert.equal(recordMatchesDepartment({ department: 'Math' }, 'Mathematics'), true);
  assert.equal(recordMatchesDepartment({ department: 'Economic' }, 'Economics'), true);
});

test('matrix filtering cannot hide returned students via stale/mismatched filters', () => {
  const records = [
    { id: '1', student_name: 'One', programme: 'SDO', work_department: 'Comers' },
    { id: '2', student_name: 'Two', programme: 'SDO', work_department: 'Library' },
  ];
  // Canonical programme/department filter matches variant labels.
  assert.equal(filterAttendanceRecords(records, {
    department: 'Commerce', departmentOptions: ['Commerce', 'Library'],
  }).filtered.length, 1);
  // Stale department from another tab/month is treated as all.
  assert.equal(filterAttendanceRecords(records, {
    department: 'Sports', departmentOptions: ['Commerce', 'Library'],
  }).filtered.length, 2);
  // Search by canonical spelling finds variant-labelled record.
  assert.equal(filterAttendanceRecords(records, { search: 'commerce' }).filtered.length, 1);
  // Server-filtered rows are trusted even if client fields differ.
  assert.equal(filterAttendanceRecords(records, {
    search: 'zzz', serverFiltered: true,
  }).filtered.length, 2);
});

test('matrix cell status tolerates date-key formats and reports no record', () => {
  const record = { daily_status: { '2026-09-18': 'PRESENT', '9/19/2026': 'ABSENT' } };
  assert.equal(getMatrixCellStatus(record, '9/18/2026'), 'PRESENT');
  assert.equal(getMatrixCellStatus(record, '2026-09-19'), 'ABSENT');
  assert.equal(getMatrixCellStatus(record, '9/20/2026'), '');
});

test('AI status mapping never reads negative forms as verified', () => {
  assert.equal(normalizeAiStatus('VERIFIED'), 'VERIFIED');
  assert.equal(normalizeAiStatus('AI_VERIFIED'), 'VERIFIED');
  assert.equal(normalizeAiStatus('VALID'), 'VERIFIED');
  assert.equal(normalizeAiStatus('NOT_VERIFIED'), 'PENDING');
  assert.equal(normalizeAiStatus('UNVERIFIED'), 'PENDING');
  assert.equal(normalizeAiStatus('INVALID'), 'REJECTED');
  assert.equal(normalizeAiStatus('FLAGGED'), 'REJECTED');
  assert.equal(normalizeAiStatus(''), 'PENDING');
  assert.equal(normalizeAiStatus('PENDING_REVIEW'), 'PENDING');
});

test('freshness: last record date, stale over 7 days, latest month with data', () => {
  const live = {
    all_submissions: [
      { date_of_attendance: '9/18/2026' },
      { date_of_attendance: '9/10/2026' },
    ],
  };
  const fresh = getDataFreshness(live, new Date(2026, 11, 30));
  assert.equal(fresh.latestRecordLabel, '18 Sep 2026');
  assert.equal(fresh.isStale, true);
  assert.ok(fresh.ageDays > 7);
  assert.equal(fresh.latestMonthWithData, 'September 2026');

  const recent = getDataFreshness(
    { freshness: { latest_record_date: '2026-12-29', latest_month_with_data: 'December 2026' } },
    new Date(2026, 11, 30));
  assert.equal(recent.latestRecordLabel, '29 Dec 2026');
  assert.equal(recent.isStale, false);
  assert.equal(recent.latestMonthWithData, 'December 2026');
});

test('Indian unambiguous date formatting everywhere', () => {
  assert.equal(formatIndianDate('9/18/2026'), '18 Sep 2026');
  assert.equal(formatIndianDate('2026-09-18'), '18 Sep 2026');
  assert.equal(formatIndianDate('18-Sep-2026'), '18 Sep 2026');
  assert.equal(formatIndianDateShort('9/18/2026'), '18 Sep');
  const recent = getRecentAttendanceData({
    latest_date: '9/18/2026',
    all_submissions: [{ id: '1', student_name: 'One', date_of_attendance: '9/18/2026', ai_status: 'VERIFIED' }],
  }, '9/18/2026');
  assert.match(recent.availableDates[0].label, /^18 Sep 2026/);
  assert.doesNotMatch(dashboard, /en-US/);
});

test('stipend chart ticks use even steps (no 900 -> 1500 jump)', () => {
  assert.deepEqual(getChartTicks(900).ticks, [0, 200, 400, 600, 800, 1000]);
  assert.deepEqual(getChartTicks(1500).ticks, [0, 250, 500, 750, 1000, 1250, 1500]);
  for (const max of [100, 650, 1400, 3000]) {
    const { ticks, step } = getChartTicks(max);
    assert.ok(ticks[ticks.length - 1] >= max);
    for (let i = 1; i < ticks.length; i++) assert.equal(ticks[i] - ticks[i - 1], step);
  }
  assert.match(dashboard, /getChartTicks\(/);
  assert.doesNotMatch(dashboard, /\[0, 200, 400, 600, 800, 1000, 1400\]/);
});

test('matrix breakdown merges duplicate taxonomy groups', () => {
  const matrix = getTestMatrixData({
    month: 'September 2026',
    dates: ['9/18/2026'],
    records: [{ id: '1', student_name: 'One', work_department: 'Comers', attendance_rate: 80 }],
    analytics: {
      overall_class_average: 80,
      department_breakdown: [
        { department: 'Comers', student_count: 2, average_attendance_rate: 80, total_present_sessions: 10 },
        { department: 'Commerce', student_count: 2, average_attendance_rate: 60, total_present_sessions: 6 },
        { department: 'Math', student_count: 1, average_attendance_rate: 90, total_present_sessions: 9 },
        { department: 'Maths', student_count: 1, average_attendance_rate: 70, total_present_sessions: 7 },
      ],
    },
  }, 'September 2026');
  assert.deepEqual(matrix.analytics.department_breakdown.map(d => d.department),
    ['Commerce', 'Mathematics']);
  assert.equal(matrix.analytics.department_breakdown[0].student_count, 4);
  assert.equal(matrix.analytics.department_breakdown[0].average_attendance_rate, 70);
});

test('dashboard: cache, stale banner, empty states, wide matrix search, scope labels', () => {
  // Loop fix preserved.
  assert.match(dashboard, /function normalizeTabId\(tabId\)/);
  // Per tab/month cache; Sync Live (manual) clears on success.
  assert.match(dashboard, /dataCacheRef/);
  assert.match(dashboard, /if \(isManual\) dataCacheRef\.current\.clear\(\)/);
  // Matrix fetch passes month only.
  // Matrix fetch must NOT send search/department server-side (polluted
  // analytics + leaked Recent filters); filtering is local.
  assert.doesNotMatch(dashboard, /programme: selectedDeptRef\.current/);
  assert.match(dashboard, /selectedMatrixMonth/);
  assert.match(dashboard, /setSelectedDept\('all'\)/);
  assert.doesNotMatch(dashboard, /search: searchRef\.current\.trim\(\)/);
  // Freshness / stale warning + last record date.
  assert.match(dashboard, /Last record:/);
  assert.match(dashboard, /Data may be stale/);
  // Default month adopts latest month with data, manual choice wins.
  assert.match(dashboard, /latestMonthWithData/);
  assert.match(dashboard, /monthTouchedRef/);
  // Accurate filtered-empty messages; misleading one is gone.
  assert.doesNotMatch(dashboard, /No submissions recorded for this date/);
  assert.match(dashboard, /No verified submissions match the current filters/);
  assert.match(dashboard, /No students match the current search\/programme filter/);
  assert.match(dashboard, /No students or attendance records were returned for/);
  assert.match(dashboard, /Clear filters/);
  // Filtered vs total KPI scope.
  assert.match(dashboard, /Filtered Submissions/);
  assert.match(dashboard, /of \$\{unfilteredTotal\} total on this date/);
  assert.match(dashboard, /Showing \$\{totalStudents\} of \$\{matrixUnfilteredTotal\} Students \(filtered\)/);
  // Wide, labelled matrix search.
  assert.match(dashboard, /id="matrix-search"/);
  assert.match(dashboard, /min-w-\[240px\] sm:min-w-\[340px\]/);
  assert.match(dashboard, /Search students/);
  // No-record honesty in portal + matrix.
  assert.match(dashboard, /Present \(Valid\)/);
  assert.match(dashboard, /No record \/ Upcoming/);
});


test('sheet M/D dates: 9/12 is 12 Sep never 9 Dec; ISO and raw group together', () => {
  assert.equal(isoDateKey('9/12/2026'), '2026-09-12');
  assert.equal(isoDateKey('9/30/2026'), '2026-09-30');
  assert.equal(isoDateKey('8/31/2026'), '2026-08-31');
  assert.equal(isoDateKey('2026-09-18'), '2026-09-18');
  assert.equal(parseAttendanceDate('9/31/2026'), null);
  assert.equal(formatIndianDate('9/12/2026'), '12 Sep 2026');
  const recent = getRecentAttendanceData({
    latest_date: '2026-09-21',
    dates: ['2026-09-21', '9/18/2026'],
    all_submissions: [
      { id: '1', student_name: 'One', date_of_attendance: '9/18/2026', ai_status: 'VERIFIED' },
      { id: '2', student_name: 'Two', date_of_attendance: '2026-09-18', ai_status: 'VERIFIED' },
      { id: '3', student_name: 'Three', date_of_attendance: '2026-09-21', ai_status: 'VERIFIED' },
    ],
  }, '9/18/2026');
  assert.deepEqual(recent.availableDates.map(d => d.date), ['2026-09-21', '2026-09-18']);
  assert.equal(recent.records.length, 2);
  const matrix = getTestMatrixData({
    month: 'September 2026',
    dates: ['9/2/2026', '2026-09-01', '9/2/2026'],
    records: [{ id: '1', student_name: 'One', daily_status: { '2026-09-01': 'PRESENT' } }],
  }, 'September 2026');
  assert.deepEqual(matrix.dates, ['2026-09-01', '2026-09-02']);
});

test('months come from API data, endpoints are unified attendance API', async () => {
  const { getAvailableMonths } = await import('../src/components/attendance/attendanceDataProcessor.js');
  assert.deepEqual(
    getAvailableMonths({ available_month_options: [{ label: 'September 2026' }, { label: 'December 2026' }] }),
    ['September 2026', 'December 2026']);
  const src = readFileSync(new URL('../src/components/attendance/AttendanceDashboard.jsx', import.meta.url), 'utf8');
  assert.match(src, /\/attendance\/recent/);
  assert.match(src, /\/attendance\/portal/);
  assert.match(src, /\/attendance\/matrix/);
  assert.doesNotMatch(src, /notes\/sheets/);
});
