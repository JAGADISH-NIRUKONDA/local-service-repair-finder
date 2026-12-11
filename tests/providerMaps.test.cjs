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

const { getGoogleMapsSearchUrl } = require('../src/lib/providerMaps.ts');

test('returns no map action URL when the address is missing or blank', () => {
  for (const address of [undefined, null, '', '   ', '\n\t']) {
    assert.equal(getGoogleMapsSearchUrl(address), null);
  }
});

test('trims and safely encodes the address in a Google Maps search URL', () => {
  assert.equal(
    getGoogleMapsSearchUrl('  10 Market Road, Block #4 & Lane  '),
    'https://www.google.com/maps/search/?api=1&query=10%20Market%20Road%2C%20Block%20%234%20%26%20Lane'
  );
});
