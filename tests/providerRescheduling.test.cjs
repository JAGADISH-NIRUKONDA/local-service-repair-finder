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
  assertCanRequestProviderReschedule,
  createProviderRescheduleRequest,
  isProviderRescheduleEligible,
  resolveProviderRescheduleRequest,
  validateProviderRescheduleSlot,
} = require('../src/lib/providerRescheduling.ts');

const slot = {
  scheduledDate: '2026-12-15',
  scheduledStartTime: '10:00',
  scheduledEndTime: '12:00',
};
const now = new Date('2026-12-10T08:00:00');
const booking = (overrides = {}) => ({
  id: 'booking-1',
  technicianId: 'provider-1',
  status: 'ASSIGNED',
  scheduledDate: '2026-12-14',
  scheduledStartTime: '10:00',
  scheduledEndTime: '12:00',
  scheduledSlot: 'Mon, Dec 14, 10:00 AM–12:00 PM',
  address: '12 North Park Road',
  timeline: [],
  ...overrides,
});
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

test('only confirmed or accepted booking statuses are eligible', () => {
  assert.equal(isProviderRescheduleEligible('BOOKED'), true);
  assert.equal(isProviderRescheduleEligible('ASSIGNED'), true);
  for (const status of ['ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED', 'DECLINED']) {
    assert.equal(isProviderRescheduleEligible(status), false, status);
  }
  assert.throws(
    () => assertCanRequestProviderReschedule(booking({ status: 'IN_PROGRESS' }), 'provider-1'),
    /Only confirmed or accepted/
  );
});

test('approval applies the requested date and time', () => {
  const current = booking();
  current.rescheduleRequest = createProviderRescheduleRequest('request-1', slot, '2026-12-10T08:00:00.000Z');

  resolveProviderRescheduleRequest(current, 'request-1', 'APPROVE', '2026-12-10T09:00:00.000Z');

  assert.equal(current.rescheduleRequest.status, 'APPROVED');
  assert.equal(current.scheduledDate, slot.scheduledDate);
  assert.equal(current.scheduledStartTime, slot.scheduledStartTime);
  assert.equal(current.scheduledEndTime, slot.scheduledEndTime);
  assert.equal(current.scheduledSlot, current.rescheduleRequest.scheduledSlot);
});

test('rejection leaves the original appointment unchanged', () => {
  const current = booking();
  const original = {
    date: current.scheduledDate,
    start: current.scheduledStartTime,
    end: current.scheduledEndTime,
    label: current.scheduledSlot,
  };
  current.rescheduleRequest = createProviderRescheduleRequest('request-1', slot, '2026-12-10T08:00:00.000Z');

  resolveProviderRescheduleRequest(current, 'request-1', 'REJECT', '2026-12-10T09:00:00.000Z');

  assert.equal(current.rescheduleRequest.status, 'REJECTED');
  assert.deepEqual(
    [current.scheduledDate, current.scheduledStartTime, current.scheduledEndTime, current.scheduledSlot],
    [original.date, original.start, original.end, original.label]
  );
});

test('rejects a slot that overlaps another assigned provider booking', () => {
  const current = booking();
  const conflictingBooking = booking({
    id: 'booking-2',
    scheduledDate: slot.scheduledDate,
    scheduledStartTime: '11:00',
    scheduledEndTime: '13:00',
  });

  assert.throws(
    () => validateProviderRescheduleSlot(
      current,
      'provider-1',
      provider,
      [current, conflictingBooking],
      slot,
      now
    ),
    /conflicts with booking booking-2/
  );
});

test('ignores the booking being moved when checking its new slot', () => {
  const current = booking({
    scheduledDate: slot.scheduledDate,
    scheduledStartTime: '10:00',
    scheduledEndTime: '12:00',
  });
  const newSlot = { ...slot, scheduledStartTime: '11:00', scheduledEndTime: '13:00' };

  assert.doesNotThrow(() => validateProviderRescheduleSlot(
    current,
    'provider-1',
    provider,
    [current],
    newSlot,
    now
  ));
});

test('prevents a second pending request for the same booking', () => {
  const current = booking({
    rescheduleRequest: createProviderRescheduleRequest('request-1', slot, '2026-12-10T08:00:00.000Z'),
  });
  assert.throws(
    () => assertCanRequestProviderReschedule(current, 'provider-1'),
    /already awaiting customer approval/
  );
});
