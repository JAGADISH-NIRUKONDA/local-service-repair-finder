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
  assertNoProviderJobConflict,
  findProviderJobConflict,
} = require('../src/lib/providerJobConflicts.ts');

const slot = {
  scheduledDate: '2026-12-15',
  scheduledStartTime: '10:00',
  scheduledEndTime: '12:00',
};
const appointment = (overrides = {}) => ({
  id: 'BK-2301',
  technicianId: 'provider-1',
  status: 'ASSIGNED',
  scheduledDate: '2026-12-15',
  scheduledStartTime: '11:00',
  scheduledEndTime: '13:00',
  ...overrides,
});

test('finds overlapping appointments assigned to the same provider', () => {
  const conflict = appointment();
  assert.equal(
    findProviderJobConflict('provider-1', slot, [conflict]),
    conflict
  );
});

test('allows non-overlapping appointments, including adjacent time boundaries', () => {
  const adjacent = appointment({
    scheduledStartTime: '12:00',
    scheduledEndTime: '14:00',
  });
  assert.equal(findProviderJobConflict('provider-1', slot, [adjacent]), undefined);
});

test('ignores other providers and completed or declined appointments', () => {
  const rows = [
    appointment({ id: 'other-provider', technicianId: 'provider-2' }),
    appointment({ id: 'complete', status: 'COMPLETED' }),
    appointment({ id: 'declined', status: 'DECLINED' }),
  ];
  assert.equal(findProviderJobConflict('provider-1', slot, rows), undefined);
});

test('treats an existing BOOKED request as a reserved appointment slot', () => {
  assert.equal(
    findProviderJobConflict('provider-1', slot, [appointment({ status: 'BOOKED' })])?.status,
    'BOOKED'
  );
});

test('reports the conflicting booking date and time', () => {
  assert.throws(
    () => assertNoProviderJobConflict('provider-1', slot, [appointment()]),
    /BK-2301 on 2026-12-15 from 11:00 to 13:00/
  );
});

test('supports excluding the current booking during rescheduling', () => {
  const currentBooking = appointment({ id: 'BK-current' });
  assert.equal(
    findProviderJobConflict('provider-1', slot, [currentBooking], currentBooking.id),
    undefined
  );
});
