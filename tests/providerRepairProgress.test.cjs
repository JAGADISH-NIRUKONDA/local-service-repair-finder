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

const { validateProviderRepairProgress } = require('../src/lib/providerRepairProgress.ts');

const inProgressBooking = {
  status: 'IN_PROGRESS',
  technicianId: 'provider-1',
  timeline: [{ status: 'IN_PROGRESS', timestamp: '2026-12-11T08:00:00.000Z', note: 'Repair started' }],
};

test('accepts a new progress update from the assigned provider and trims it', () => {
  assert.equal(
    validateProviderRepairProgress(inProgressBooking, 'provider-1', '  Inspecting the unit  '),
    'Inspecting the unit'
  );
});

test('rejects progress updates outside an active repair', () => {
  for (const status of ['BOOKED', 'ASSIGNED', 'ON_THE_WAY', 'COMPLETED', 'DECLINED']) {
    assert.throws(
      () => validateProviderRepairProgress({ ...inProgressBooking, status }, 'provider-1', 'Update'),
      /only be updated while a job is in progress/
    );
  }
});

test('rejects empty, oversized, duplicate updates and other providers', () => {
  assert.throws(() => validateProviderRepairProgress(inProgressBooking, 'provider-1', '  '), /Enter a repair progress/);
  assert.throws(() => validateProviderRepairProgress(inProgressBooking, 'provider-1', 'x'.repeat(251)), /250 characters/);
  assert.throws(() => validateProviderRepairProgress(inProgressBooking, 'provider-1', 'Repair started'), /already been recorded/);
  assert.throws(() => validateProviderRepairProgress(inProgressBooking, 'provider-2', 'Update'), /not assigned/);
});
