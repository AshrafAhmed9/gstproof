'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { cleanInvoice } = require('../fixtures/edge-cases');

const root = path.resolve(__dirname, '..');

test('check-json rejects empty and non-e-invoice JSON instead of reporting a clean result', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-check-json-'));
  try {
    for (const [name, input] of [
      ['empty.json', {}],
      ['adapter-shape.json', { items: [{ gross: 100, taxable: 100 }] }],
      ['empty-lines.json', { ItemList: [], ValDtls: {} }],
    ]) {
      const file = path.join(directory, name);
      fs.writeFileSync(file, JSON.stringify(input));
      const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file, '--json'], {
        cwd: root,
        encoding: 'utf8',
      });

      assert.equal(result.status, 2, `${name} should be rejected as unsupported`);
      assert.match(result.stderr, /Unsupported input/);
      assert.equal(result.stdout, '');
    }
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('check-json continues to accept the supported doc wrapper', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-check-json-'));
  try {
    const file = path.join(directory, 'wrapped.json');
    fs.writeFileSync(file, JSON.stringify({ doc: cleanInvoice() }));
    const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file, '--json'], {
      cwd: root,
      encoding: 'utf8',
    });

    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.summary.errors, 0);
    assert.equal(report.summary.cleanCases, 1);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('check-json keeps supported line-presence violations in the rule findings', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-check-json-'));
  try {
    const invoice = cleanInvoice();
    delete invoice.ItemList[0].Qty;
    delete invoice.ItemList[0].Unit;
    const file = path.join(directory, 'missing-line-fields.json');
    fs.writeFileSync(file, JSON.stringify(invoice));
    const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file, '--json'], {
      cwd: root,
      encoding: 'utf8',
    });

    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(result.stdout);
    const ruleIds = report.cases[0].findings.map((finding) => finding.ruleId);
    assert.ok(ruleIds.includes('IRP-2238'));
    assert.ok(ruleIds.includes('IRP-2239'));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('check-json prints a concise finding and preserves full JSON with --json and --out', () => {
  const file = 'samples/twinntechies.json';
  const plain = spawnSync(process.execPath, ['src/cli.js', 'check-json', file], {cwd: root, encoding: 'utf8'});
  assert.equal(plain.status, 1);
  assert.match(plain.stdout, /IRP-2189/);
  assert.match(plain.stdout, /Expected: ₹962\.00\s+Actual: ₹1062\.00\s+Delta: ₹100\.00/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-output-'));
  try {
    const json = spawnSync(process.execPath, ['src/cli.js', 'check-json', file, '--json', '--out', dir], {cwd: root, encoding: 'utf8'});
    assert.equal(json.status, 1);
    const report = JSON.parse(json.stdout);
    assert.equal(report.cases[0].findings[0].ruleId, 'IRP-2189');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'run.json'))), report);
    assert.ok(fs.existsSync(path.join(dir, 'report.md')));
  } finally { fs.rmSync(dir, {recursive:true, force:true}); }
});

test('trusted expected POS is explicit, validated and retained for a saved replay', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gstproof-pos-'));
  try {
    const args = ['src/cli.js', 'check-json', 'samples/place-of-supply.json'];
    const plain = spawnSync(process.execPath, args, {cwd:root, encoding:'utf8'});
    assert.equal(plain.status, 0);
    const withPos = spawnSync(process.execPath, [...args, '--expected-pos', '29', '--json', '--out', dir], {cwd:root, encoding:'utf8'});
    assert.equal(withPos.status, 1);
    const report = JSON.parse(withPos.stdout);
    assert.equal(report.expectedPlaceOfSupply, '29');
    assert.equal(report.cases[0].findings.find(f => f.field === 'BuyerDtls.Pos').expected, '29');
    const generated = spawnSync(process.execPath, ['src/cli.js','repro',dir,'--finding','finding-00001'], {cwd:root, encoding:'utf8'});
    assert.equal(generated.status, 0, generated.stderr);
    const replay = spawnSync(process.execPath, ['--test',generated.stdout.trim()], {cwd:root, encoding:'utf8',env:{...process.env,GSTPROOF_ROOT:root}});
    assert.equal(replay.status, 0, replay.stderr);
    for (const invalid of ['2','00','39','abc']) {
      const result = spawnSync(process.execPath, [...args, '--expected-pos', invalid], {cwd:root, encoding:'utf8'});
      assert.equal(result.status, 2);
      assert.match(result.stderr, /--expected-pos/);
    }
  } finally { fs.rmSync(dir, {recursive:true, force:true}); }
});
