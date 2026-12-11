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

const { getProviderActiveJobs } = require('../src/lib/providerActiveJobs.ts');

const booking = (id, overrides = {}) => ({
  id,
  technicianId: 'provider-1',
  status: 'ASSIGNED',
  scheduledDate: '2026-12-15',
  scheduledStartTime: '10:00',
  ...overrides,
});

test('returns only active jobs assigned to the selected provider in appointment order', () => {
  const jobs = [
    booking('later', { scheduledStartTime: '14:00' }),
    booking('other-provider', { technicianId: 'provider-2' }),
    booking('pending', { status: 'BOOKED' }),
    booking('completed', { status: 'COMPLETED' }),
    booking('en-route', { status: 'ON_THE_WAY', scheduledStartTime: '09:00' }),
    booking('in-progress', { status: 'IN_PROGRESS', scheduledDate: '2026-12-14' }),
  ];

  assert.deepEqual(
    getProviderActiveJobs(jobs, 'provider-1').map((job) => job.id),
    ['in-progress', 'en-route', 'later']
  );
});

test('returns an empty list when the provider has no active jobs', () => {
  assert.deepEqual(
    getProviderActiveJobs([booking('pending', { status: 'BOOKED' })], 'provider-1'),
    []
  );
});

