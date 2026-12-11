const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  module._compile(output, filename);
};

const {
  getProviderDailySchedule,
  getProviderWeeklySchedule,
} = require('../src/lib/providerDailyJobSchedule.ts');

const booking = (id, overrides = {}) => ({
  id,
  technicianId: 'provider-1',
  scheduledDate: '2026-12-14',
  scheduledStartTime: '10:00',
  status: 'BOOKED',
  ...overrides,
});

test('filters a selected day to the provider and supported active or completed statuses', () => {
  const rows = [
    booking('other-provider', { technicianId: 'provider-2' }),
    booking('other-day', { scheduledDate: '2026-12-15' }),
    booking('declined', { status: 'DECLINED' }),
    booking('completed', { status: 'COMPLETED' }),
    booking('pending'),
  ];

  assert.deepEqual(
    getProviderDailySchedule(rows, 'provider-1', '2026-12-14').map(({ id }) => id),
    ['completed', 'pending']
  );
});

test('sorts scheduled jobs by appointment start time and places missing times last', () => {
  const rows = [
    booking('late', { scheduledStartTime: '15:30' }),
    booking('early', { scheduledStartTime: '08:00' }),
    booking('time-unavailable', { scheduledStartTime: undefined }),
  ];

  assert.deepEqual(
    getProviderDailySchedule(rows, 'provider-1', '2026-12-14').map(({ id }) => id),
    ['early', 'late', 'time-unavailable']
  );
});

test('returns an empty schedule when no provider jobs match the selected date', () => {
  assert.deepEqual(getProviderDailySchedule([], 'provider-1', '2026-12-14'), []);
  assert.deepEqual(
    getProviderDailySchedule([booking('tomorrow')], 'provider-1', '2026-12-15'),
    []
  );
});

test('groups provider bookings into Monday through Sunday and sorts each day', () => {
  const rows = [
    booking('wednesday', { scheduledDate: '2026-12-16', scheduledStartTime: '13:00' }),
    booking('monday-late', { scheduledDate: '2026-12-14', scheduledStartTime: '16:00' }),
    booking('monday-early', { scheduledDate: '2026-12-14', scheduledStartTime: '09:00' }),
    booking('other-provider', { scheduledDate: '2026-12-14', technicianId: 'provider-2' }),
  ];
  const week = getProviderWeeklySchedule(rows, 'provider-1', '2026-12-16');

  assert.deepEqual(week.map(({ date }) => date), [
    '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17',
    '2026-12-18', '2026-12-19', '2026-12-20',
  ]);
  assert.deepEqual(week[0].bookings.map(({ id }) => id), ['monday-early', 'monday-late']);
  assert.deepEqual(week[2].bookings.map(({ id }) => id), ['wednesday']);
});

test('returns the same week when selected using its Sunday date and rejects invalid dates', () => {
  const sundaySelection = getProviderWeeklySchedule([], 'provider-1', '2026-12-20');

  assert.equal(sundaySelection[0].date, '2026-12-14');
  assert.equal(sundaySelection[6].date, '2026-12-20');
  assert.deepEqual(getProviderWeeklySchedule([], 'provider-1', '2026-02-30'), []);
});
