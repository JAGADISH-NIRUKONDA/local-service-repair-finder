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

const { validateProviderBookingAcceptance } = require('../src/lib/providerBookingAcceptance.ts');

const provider = {
  id: 'provider-1',
  isOnline: true,
  area: 'North Park',
  workingHours: Object.fromEntries(
    ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      .map((day) => [day, {
        enabled: true,
        start: '09:00',
        end: '17:00',
        breakStart: '',
        breakEnd: '',
      }])
  ),
};
const request = {
  id: 'BK-request',
  technicianId: provider.id,
  status: 'BOOKED',
  scheduledDate: '2026-12-15',
  scheduledStartTime: '10:00',
  scheduledEndTime: '12:00',
  address: '12 North Park Road',
};
const now = new Date('2026-12-10T08:00:00');

test('blocks acceptance when another reserved appointment overlaps', () => {
  const conflict = {
    ...request,
    id: 'BK-conflict',
    status: 'ASSIGNED',
    scheduledStartTime: '11:00',
    scheduledEndTime: '13:00',
  };

  assert.throws(
    () => validateProviderBookingAcceptance(
      request,
      provider.id,
      provider,
      [request, conflict],
      now
    ),
    /BK-conflict on 2026-12-15 from 11:00 to 13:00/
  );
});

test('allows acceptance when the existing appointment ends at the selected start', () => {
  const adjacent = {
    ...request,
    id: 'BK-adjacent',
    status: 'ASSIGNED',
    scheduledStartTime: '12:00',
    scheduledEndTime: '14:00',
  };

  assert.doesNotThrow(() => validateProviderBookingAcceptance(
    request,
    provider.id,
    provider,
    [request, adjacent],
    now
  ));
});
