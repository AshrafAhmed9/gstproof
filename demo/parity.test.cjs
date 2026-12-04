'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { checkInvoice } = require('../src/engine');
const { checkEInvoice } = require('../src/einvoice-run');
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const root = path.resolve(__dirname, '..');
const browser = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'engine.bundle.js'), 'utf8'), browser);
for (const [name, context, expected] of [['clean',{},[]], ['twinntechies',{},['IRP-2189','IRP-2189-DISCOUNT-DOUBLE-COUNT']], ['place-of-supply',{expectedPlaceOfSupply:'29'},['IGST-7-8/IRP-2172-2174']]]) {
  test(`${name}: browser engine matches Node`, () => {
    const sample=JSON.parse(fs.readFileSync(path.join(root,'samples',`${name}.json`),'utf8'));
    const result=browser.GSTProof.checkInvoice(sample,context);
    assert.deepEqual(JSON.parse(JSON.stringify(result)),JSON.parse(JSON.stringify(checkInvoice(sample,context))));
    assert.deepEqual(Array.from(result.findings, f=>f.ruleId),expected);
    if(name==='place-of-supply') assert.equal(checkInvoice(sample).findings.some(f=>f.field==='BuyerDtls.Pos'),false);
  });
}

test('browser export can generate and run a stored-input CLI replay with trusted context', (t) => {
  const runDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-browser-run-'));
  t.after(() => fs.rmSync(runDirectory, { recursive: true, force: true }));
  const sample = require('../samples/place-of-supply.json');
  const options = { expectedPlaceOfSupply: '29', caseId: 'invoice.json' };
  const exported = JSON.stringify(browser.GSTProof.checkEInvoice(sample, options));

  assert.deepEqual(JSON.parse(exported), checkEInvoice(sample, options));
  const run = JSON.parse(exported);
  assert.equal(run.summary.errors, 1);
  assert.equal(run.cases[0].findings[0].field, 'BuyerDtls.Pos');
  assert.equal(run.expectedPlaceOfSupply, '29');
  fs.writeFileSync(path.join(runDirectory, 'run.json'), exported);

  const generated = spawnSync(process.execPath, [
    'src/cli.js', 'repro', runDirectory, '--finding', run.cases[0].findings[0].id,
  ], { cwd: root, encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const replay = spawnSync(process.execPath, ['--test', generated.stdout.trim()], { encoding: 'utf8', env });
  assert.equal(replay.status, 0, replay.stdout + replay.stderr);
  assert.match(replay.stdout, /stored-input detection replay/);
});

test('the browser rejects invalid expected states and coerced required amounts', () => {
  const sample = require('../samples/clean.json');
  assert.throws(() => browser.GSTProof.checkEInvoice(sample, { expectedPlaceOfSupply: '00' }), /two-digit state or territory code/);
  for (const value of [true, [], [0], '   ']) {
    const invalid = { ...sample, ValDtls: { ...sample.ValDtls, TotInvVal: value } };
    assert.throws(() => browser.GSTProof.checkEInvoice(invalid, {}), /Unsupported or incomplete invoice/);
  }
});
