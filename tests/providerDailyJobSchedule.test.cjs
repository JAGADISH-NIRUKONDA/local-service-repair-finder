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

const { getProviderDailySchedule } = require('../src/lib/providerDailyJobSchedule.ts');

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
