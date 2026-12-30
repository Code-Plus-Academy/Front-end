import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACADEMIC_MONTHS,
  normalizeAttendanceValue,
  getDepartmentOptions,
  recordMatchesDepartment,
  recordMatchesSearch,
  getCurrentAcademicMonth,
  getRecentAttendanceData,
  getStudentPortalData,
  getTestMatrixData,
} from '../src/components/attendance/attendanceDataProcessor.js';

const sdoRecord = {
  id: '41',
  student_id: '41',
  roll_no: '41',
  student_name: 'Atharva Balasaheb Kapse',
  programme: 'SDO',
  student_class: 'TYBCS',
  class: 'TYBCS',
  work_department: 'Library',
  department: 'TYBCS',
  email: 'atharva@example.com',
  ai_status: 'VERIFIED',
  date_of_attendance: '12/29/2026',
};

test('academic months stay Aug 2026 - Feb 2027 and current month is clamped', () => {
  assert.deepEqual(ACADEMIC_MONTHS, [
    'August 2026', 'September 2026', 'October 2026', 'November 2026',
    'December 2026', 'January 2027', 'February 2027',
  ]);
  assert.equal(getCurrentAcademicMonth(new Date(2026, 11, 30)), 'December 2026');
  assert.equal(getCurrentAcademicMonth(new Date(2026, 0, 15)), 'August 2026');
  assert.equal(getCurrentAcademicMonth(new Date(2027, 5, 15)), 'February 2027');
});

test('normalizeAttendanceValue trims, collapses space, upper-cases', () => {
  assert.equal(normalizeAttendanceValue('  sdo '), 'SDO');
  assert.equal(normalizeAttendanceValue('ty  bcs'), 'TY BCS');
  assert.equal(normalizeAttendanceValue(null), '');
  assert.equal(normalizeAttendanceValue(undefined), '');
});

test('SDO is a department option and matches programme filter', () => {
  const options = getDepartmentOptions({
    department_options: ['SDO', 'TYBCS', 'Library'],
    all_submissions: [sdoRecord],
  });
  assert.ok(options.includes('SDO'));
  assert.equal(recordMatchesDepartment(sdoRecord, 'SDO'), true);
  assert.equal(recordMatchesDepartment(sdoRecord, ' sdo '), true);
  assert.equal(recordMatchesDepartment(sdoRecord, 'TYBCS'), true); // student_class
  assert.equal(recordMatchesDepartment(sdoRecord, 'Library'), true); // work_department
  assert.equal(recordMatchesDepartment(sdoRecord, 'SYBA'), false);
  assert.equal(recordMatchesDepartment(sdoRecord, 'all'), true);
});

test('department options come from all submissions, not the selected date', () => {
  const live = {
    latest_date: '12/29/2026',
    department_options: ['SDO'],
    all_submissions: [
      { ...sdoRecord, date_of_attendance: '12/29/2026' },
      {
        id: '5', student_name: 'Other Student', programme: 'SDO',
        student_class: 'TYBA', work_department: 'Sports', department: 'TYBA',
        ai_status: 'PENDING', date_of_attendance: '12/28/2026',
      },
    ],
  };
  const processed = getRecentAttendanceData(live, '12/29/2026');
  assert.equal(processed.records.length, 1);
  // TYBA / Sports only exist on the other date but must still be options.
  assert.ok(processed.department_options.includes('SDO'));
  assert.ok(processed.department_options.includes('TYBA'));
  assert.ok(processed.department_options.includes('Sports'));
  assert.deepEqual(
    processed.availableDates.map(d => d.date),
    ['12/29/2026', '12/28/2026']
  );
  // Changing the session date filters locally from all_submissions.
  const otherDay = getRecentAttendanceData(live, '12/28/2026');
  assert.equal(otherDay.records.length, 1);
  assert.equal(otherDay.records[0].student_name, 'Other Student');
});

test('search matches name, roll, programme, class, work department, email, status', () => {
  assert.equal(recordMatchesSearch(sdoRecord, 'atharva'), true);
  assert.equal(recordMatchesSearch(sdoRecord, '41'), true);
  assert.equal(recordMatchesSearch(sdoRecord, 'sdo'), true);
  assert.equal(recordMatchesSearch(sdoRecord, 'TYB'), true); // partial class
  assert.equal(recordMatchesSearch(sdoRecord, 'libr'), true); // partial work dept
  assert.equal(recordMatchesSearch(sdoRecord, 'EXAMPLE.com'), true);
  assert.equal(recordMatchesSearch(sdoRecord, 'verified'), true);
  assert.equal(recordMatchesSearch(sdoRecord, 'sdo library'), true);
  assert.equal(recordMatchesSearch(sdoRecord, 'nonexistent'), false);
  assert.equal(recordMatchesSearch(sdoRecord, ''), true);
});

test('no live data means empty structures, never fabricated records', () => {
  for (const empty of [null, undefined, {}, { submissions: [], all_submissions: [], records: [] }]) {
    const recent = getRecentAttendanceData(empty, '');
    assert.deepEqual(recent.records, []);
    assert.deepEqual(recent.availableDates, []);
    assert.equal(recent.date, '');
    assert.equal(recent.summary.totalSubmissions, 0);
  }
  const portal = getStudentPortalData(null, '41', 'December 2026');
  assert.deepEqual(portal.ledgerRows, []);
  assert.deepEqual(portal.monthlyBreakdown, []);
  assert.deepEqual(portal.students, []);
  assert.equal(portal.student, null);
  assert.equal(portal.daysPresent, 0);
  assert.equal(portal.estimatedPay, '₹0.00');

  const matrix = getTestMatrixData(null, 'December 2026');
  assert.deepEqual(matrix.records, []);
  assert.deepEqual(matrix.dates, []);
  assert.deepEqual(matrix.analytics.department_breakdown, []);
});

test('portal passes through the backend month ledger/breakdown; empty month stays empty', () => {
  const december = {
    month: 'December 2026',
    student: sdoRecord,
    students: [sdoRecord],
    summary: {
      total_calendar_days: 31, eligible_sessions: 10, valid_present_sessions: 8,
      absent_sessions: 2, holiday_sessions: 1, attendance_rate: 80,
      session_hours: 32, rate_per_session: 65,
      estimated_monthly_stipend: 520, formatted_stipend: '₹520.00', standing: 'Good Standing',
    },
    daily_records: [{
      date: '12/29/2026', programme: 'SDO', student_class: 'TYBCS',
      work_department: 'Library', department: 'TYBCS',
      attendance_status: 'PRESENT', is_valid_attendance: true,
      explanation: 'Verified', proof_url: 'https://example.com/proof',
    }],
    monthly_breakdown: [{
      month: 'December 2026', daysPresent: 8, workingDaysToDate: 10,
      attendanceRate: 80, status: 'In Progress', payout: 520, formattedPayout: '₹520.00',
    }],
  };
  const processed = getStudentPortalData(december, '41', 'December 2026');
  assert.equal(processed.month, 'December 2026');
  assert.equal(processed.ledgerRows.length, 1);
  assert.equal(processed.ledgerRows[0].programme, 'SDO');
  assert.equal(processed.monthlyBreakdown.length, 1);
  assert.equal(processed.monthlyBreakdown[0].month, 'December 2026');
  assert.equal(processed.students[0].displayName, '#41 Atharva Balasaheb Kapse (SDO • TYBCS • Library)');

  // A different, empty month must not reuse December (or September) rows.
  const emptyMonth = getStudentPortalData(
    { month: 'January 2027', students: [sdoRecord], summary: null, daily_records: [] },
    '41', 'January 2027'
  );
  assert.equal(emptyMonth.month, 'January 2027');
  assert.deepEqual(emptyMonth.ledgerRows, []);
  assert.deepEqual(emptyMonth.monthlyBreakdown, []);
});

test('matrix passes through backend month records/options; empty month stays empty', () => {
  const live = {
    month: 'December 2026',
    dates: ['12/29/2026'],
    department_options: ['SDO', 'TYBCS', 'Library'],
    records: [{
      ...sdoRecord, attendance_rate: 80, present_days: 8,
      numeric_payout: 520, daily_status: { '12/29/2026': 'PRESENT' },
    }],
    analytics: {
      overall_class_average: 80,
      student_primary_department: null,
      department_breakdown: [{
        department: 'Library', student_count: 1,
        average_attendance_rate: 80, total_present_sessions: 8,
      }],
    },
  };
  const processed = getTestMatrixData(live, 'December 2026');
  assert.equal(processed.month, 'December 2026');
  assert.equal(processed.records.length, 1);
  assert.equal(processed.records[0].programme, 'SDO');
  assert.ok(processed.department_options.includes('SDO'));
  assert.equal(processed.records[0].numeric_payout, 520);

  const empty = getTestMatrixData(
    { month: 'January 2027', dates: [], records: [], department_options: ['SDO'] },
    'January 2027'
  );
  assert.equal(empty.month, 'January 2027');
  assert.deepEqual(empty.records, []);
  assert.deepEqual(empty.dates, []);
  assert.deepEqual(empty.department_options, ['SDO']);
});
