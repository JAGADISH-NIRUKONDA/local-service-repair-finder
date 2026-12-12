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
  countUnreadProviderRequests,
  findUnseenProviderRequests,
  markAllProviderRequestsRead,
  markProviderRequestRead,
} = require('../src/lib/providerRequestNotifications.ts');

const request = (id, technicianId = 'provider-1', status = 'BOOKED') => ({
  id,
  technicianId,
  status,
});

test('finds only unseen pending requests assigned to the active provider', () => {
  const requests = [
    request('new-request'),
    request('already-seen'),
    request('other-provider', 'provider-2'),
    request('already-handled', 'provider-1', 'ASSIGNED'),
  ];
  const found = findUnseenProviderRequests(
    requests,
    'provider-1',
    new Set(['already-seen'])
  );

  assert.deepEqual(found.map(({ id }) => id), ['new-request']);
});

test('repeated snapshots do not produce a second notification for the same booking', () => {
  const requestRecord = request('request-1');
  const seenIds = new Set();
  const first = findUnseenProviderRequests([requestRecord], 'provider-1', seenIds);
  first.forEach(({ id }) => seenIds.add(id));

  assert.equal(first.length, 1);
  assert.deepEqual(findUnseenProviderRequests([requestRecord], 'provider-1', seenIds), []);
});

test('empty request and notification collections stay empty', () => {
  assert.deepEqual(findUnseenProviderRequests([], 'provider-1', new Set()), []);
  assert.equal(countUnreadProviderRequests([]), 0);
});

test('read actions update the unread badge count', () => {
  const notifications = [
    { booking: request('request-1'), isRead: false },
    { booking: request('request-2'), isRead: false },
  ];
  const oneRead = markProviderRequestRead(notifications, 'request-1');

  assert.equal(countUnreadProviderRequests(notifications), 2);
  assert.equal(countUnreadProviderRequests(oneRead), 1);
  assert.equal(countUnreadProviderRequests(markAllProviderRequestsRead(oneRead)), 0);
});
