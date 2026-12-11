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

const { getProviderAppointmentDetails } = require('../src/lib/providerAppointmentDetails.ts');

test('projects appointment data for the provider without customer contact fields', () => {
  const booking = {
    id: 'BK-2301',
    customerName: 'Asha Rao',
    customerPhone: '+91 90000 12345',
    categoryId: 'plumber',
    technicianId: 'provider-1',
    problemSummary: 'Kitchen tap repair',
    scheduledSlot: 'Mon, 9:00 AM–11:00 AM',
    scheduledDate: '2027-01-18',
    scheduledStartTime: '09:00',
    scheduledEndTime: '11:00',
    address: '10 Market Road',
    landmark: 'Near the library',
    status: 'ASSIGNED',
    pricing: { totalAmount: 548 },
  };

  const details = getProviderAppointmentDetails(booking, 'Plumbing');
  assert.deepEqual(details, {
    bookingId: 'BK-2301',
    customerName: 'Asha Rao',
    serviceName: 'Plumbing',
    problemSummary: 'Kitchen tap repair',
    scheduledDate: '2027-01-18',
    scheduledStartTime: '09:00',
    scheduledEndTime: '11:00',
    scheduledLabel: 'Mon, 9:00 AM–11:00 AM',
    address: '10 Market Road',
    landmark: 'Near the library',
    price: 548,
    status: 'ASSIGNED',
  });
  assert.equal('customerPhone' in details, false);
});

test('uses a generic service label when the category is missing', () => {
  const booking = {
    id: 'BK-2302',
    customerName: 'Customer',
    problemSummary: '',
    scheduledSlot: '',
    address: '',
    status: 'BOOKED',
    pricing: { totalAmount: 0 },
  };

  assert.equal(getProviderAppointmentDetails(booking).serviceName, 'Service');
});
