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

const { assertCanMarkProviderArrival } = require('../src/lib/providerArrival.ts');

test('allows the assigned provider to mark an en-route booking as arrived', () => {
  assert.doesNotThrow(() => assertCanMarkProviderArrival({
    status: 'ON_THE_WAY',
    technicianId: 'provider-1',
  }, 'provider-1'));
});

test('rejects arrival from statuses other than ON_THE_WAY', () => {
  for (const status of ['BOOKED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED']) {
    assert.throws(
      () => assertCanMarkProviderArrival({ status, technicianId: 'provider-1' }, 'provider-1'),
      /Only travelling bookings/
    );
  }
});

test('rejects duplicate arrival and a missing or mismatched provider', () => {
  assert.throws(
    () => assertCanMarkProviderArrival({
      status: 'ON_THE_WAY', technicianId: 'provider-1', arrivedAt: '2026-12-11T00:00:00.000Z',
    }, 'provider-1'),
    /already been marked/
  );
  const enRouteBooking = { status: 'ON_THE_WAY', technicianId: 'provider-1' };
  assert.throws(() => assertCanMarkProviderArrival(enRouteBooking, undefined), /not assigned/);
  assert.throws(() => assertCanMarkProviderArrival(enRouteBooking, 'provider-2'), /not assigned/);
});
