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

test('the demo downloads only the current run and clears example context on edit', async () => {
  const nodes = new Map();
  function element() {
    const handlers = new Map();
    const attributes = new Map();
    return {
      value: '', hidden: false, open: false, children: [],
      addEventListener(type, handler) { handlers.set(type, handler); },
      setAttribute(name, value) { attributes.set(name, value); },
      getAttribute(name) { return attributes.get(name); },
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      click() { if (!this.disabled) handlers.get('click')?.(); },
      drop(file) { return handlers.get('drop')?.({ dataTransfer: { files: [file] } }); },
      edit(value) { this.value = value; handlers.get('input')?.(); },
    };
  }
  function select(selector) {
    if (!nodes.has(selector)) nodes.set(selector, element());
    return nodes.get(selector);
  }
  const names = ['clean', 'twinntechies', 'place-of-supply'];
  const examples = names.map((name) => Object.assign(select(`[data-sample=${name}]`), {
    dataset: { sample: name }, textContent: name,
  }));
  const downloads = [];
  const document = {
    querySelector: select,
    querySelectorAll: () => examples,
    createElement: element,
    createTextNode: (text) => text,
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'), {
    document, GSTProof: browser.GSTProof, Blob,
    GSTProofSamples: Object.fromEntries(names.map((name) => [name, require(`../samples/${name}.json`)])),
    URL: {
      createObjectURL(blob) { downloads.push(blob); return 'blob:test'; },
      revokeObjectURL() {},
    },
    setTimeout: (callback) => callback(),
  });

  const download = select('#download');
  const report = select('#export');
  const code = select('#expected-pos');
  const json = select('#json');

  assert.equal(examples[1].getAttribute('aria-pressed'), 'true');
  examples[2].click();
  assert.equal(examples[1].getAttribute('aria-pressed'), 'false');
  assert.equal(examples[2].getAttribute('aria-pressed'), 'true');
  assert.equal(code.value, '29');
  assert.equal(report.hidden, false);
  download.click();
  assert.equal(JSON.parse(await downloads[0].text()).expectedPlaceOfSupply, '29');

  json.edit(json.value);
  assert.equal(examples[2].getAttribute('aria-pressed'), 'false');
  assert.equal(code.value, '');
  assert.equal(report.hidden, true);
  download.click();
  assert.equal(downloads.length, 1);

  code.edit('29');
  select('#check').click();
  download.click();
  assert.equal(JSON.parse(await downloads[1].text()).summary.errors, 1);

  examples[0].click();
  download.click();
  const cleanRun = JSON.parse(await downloads[2].text());
  assert.equal(cleanRun.expectedPlaceOfSupply, undefined);
  assert.equal(cleanRun.summary.errors, 0);

  examples[2].click();
  const loadedExample = json.value;
  let rejectRead;
  const failedRead = json.drop({ text: () => new Promise((resolve, reject) => { rejectRead = reject; }) });
  assert.equal(select('#check').disabled, true);
  assert.equal(download.disabled, true);
  select('#check').click();
  rejectRead(new Error('read failed'));
  await failedRead;
  assert.match(select('#file-status').textContent, /Could not read/);
  assert.equal(json.value, loadedExample);
  assert.equal(code.value, '29');
  assert.equal(examples[2].getAttribute('aria-pressed'), 'true');
  assert.equal(download.disabled, false);
  download.click();
  assert.equal(JSON.parse(await downloads[3].text()).expectedPlaceOfSupply, '29');

  let finishRead;
  const olderRead = json.drop({ text: () => new Promise((resolve) => { finishRead = resolve; }) });
  examples[0].click();
  finishRead(loadedExample);
  await olderRead;
  assert.equal(examples[0].getAttribute('aria-pressed'), 'true');
  assert.equal(code.value, '');
  assert.equal(select('#file-status').textContent, '');
  assert.equal(JSON.parse(json.value).BuyerDtls.Pos, require('../samples/clean.json').BuyerDtls.Pos);
});
