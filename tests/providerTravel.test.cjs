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

const { assertCanStartProviderTravel } = require('../src/lib/providerTravel.ts');

test('allows the assigned provider to start travelling for an accepted job', () => {
  assert.doesNotThrow(() => assertCanStartProviderTravel({
    status: 'ASSIGNED',
    technicianId: 'provider-1',
  }, 'provider-1'));
});

test('rejects starting travel from ineligible booking statuses', () => {
  for (const status of ['BOOKED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED', 'DECLINED']) {
    assert.throws(
      () => assertCanStartProviderTravel({ status, technicianId: 'provider-1' }, 'provider-1'),
      /Only accepted bookings/
    );
  }
});

test('rejects a missing or mismatched provider identity', () => {
  const assignedBooking = { status: 'ASSIGNED', technicianId: 'provider-1' };
  assert.throws(
    () => assertCanStartProviderTravel(assignedBooking, undefined),
    /not assigned to this provider/
  );
  assert.throws(
    () => assertCanStartProviderTravel(assignedBooking, 'provider-2'),
    /not assigned to this provider/
  );
});
