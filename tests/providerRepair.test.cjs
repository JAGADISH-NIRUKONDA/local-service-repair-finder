const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  module._compile(output, filename);
};

const { assertCanStartProviderRepair } = require('../src/lib/providerRepair.ts');

const arrivedBooking = {
  status: 'ON_THE_WAY',
  technicianId: 'provider-1',
  arrivedAt: '2026-12-11T08:00:00.000Z',
  otpVerified: false,
  safetyOtp: '4829',
};

test('allows the assigned provider to start repair after arrival with the valid OTP', () => {
  assert.doesNotThrow(() =>
    assertCanStartProviderRepair(arrivedBooking, 'provider-1', '4829')
  );
});

test('rejects repair start before arrival and from ineligible statuses', () => {
  assert.throws(
    () => assertCanStartProviderRepair({ ...arrivedBooking, arrivedAt: undefined }, 'provider-1', '4829'),
    /Mark your arrival/
  );
  for (const status of ['BOOKED', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'DECLINED']) {
    assert.throws(
      () => assertCanStartProviderRepair({ ...arrivedBooking, status }, 'provider-1', '4829'),
      /Only travelling bookings/
    );
  }
});

test('rejects duplicate starts, invalid OTP, and an unassigned provider', () => {
  assert.throws(
    () => assertCanStartProviderRepair({ ...arrivedBooking, otpVerified: true }, 'provider-1', '4829'),
    /already been started/
  );
  assert.throws(
    () => assertCanStartProviderRepair(arrivedBooking, 'provider-1', '0000'),
    /Invalid 4-digit Safety OTP/
  );
  assert.throws(
    () => assertCanStartProviderRepair(arrivedBooking, 'provider-2', '4829'),
    /not assigned to this provider/
  );
});
