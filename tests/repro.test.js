'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { checkInvoice } = require('../src/engine');
const { doubleDiscountInvoice } = require('../fixtures/edge-cases');

const root = path.resolve(__dirname, '..');
const cli = path.join(root, 'src/cli.js');

function makeFindingRun({ adapter = null, adapterFile = null, pin = null, input, invoice, finding, inputFile }) {
  return {
    tool: 'gstproof', adapter, adapterFile, pin, inputFile,
    cases: [{ caseId: 'saved-test-case', input, invoice, findings: [finding] }],
  };
}

function invokeRepro(runDirectory, findingId = 'finding-00001') {
  return spawnSync(process.execPath, [cli, 'repro', runDirectory, '--finding', findingId], {
    cwd: root,
    encoding: 'utf8',
  });
}

function runGenerated(testFile, env = {}) {
  const childEnv = { ...process.env, ...env };
  delete childEnv.NODE_TEST_CONTEXT;
  return spawnSync(process.execPath, ['--test', testFile], {
    cwd: root,
    env: childEnv,
    encoding: 'utf8',
  });
}

test('adapter repro is red before a fix and green after a fix, from a run folder with spaces', () => {
  const tempRoot = fs.mkdtempSync(path.join(root, '.tmp-gstproof repro '));
  try {
    const runDirectory = path.join(tempRoot, 'saved run');
    fs.mkdirSync(runDirectory, { recursive: true });
    const invoice = {
      supplierState: '27', buyerState: '27', placeOfSupply: '27',
      documentType: 'INV', discount: { amount: 100, treatment: 'pre-supply' },
      items: [{ lineNo: '1', gross: 1000, discount: 0, taxable: 1000,
        taxRate: 18, cgst: 90, sgst: 90, igst: 0, total: 1180 }],
      totals: { taxable: 1000, cgst: 90, sgst: 90, igst: 0, total: 1080, roundOff: 0 },
    };
    const detected = checkInvoice(invoice).findings.find((finding) =>
      finding.ruleId === 'GST-CALCULATION-AFTER-DISCOUNT' && finding.field === 'totals.total');
    assert.ok(detected);
    detected.id = 'finding-00001';
    fs.writeFileSync(path.join(runDirectory, 'run.json'), JSON.stringify(makeFindingRun({
      adapter: 'Fake Discount App',
      adapterFile: path.join(root, 'tests/fixtures/repro-fake-adapter.mjs'),
      pin: 'test-pin',
      input: { caseId: 'fake-discount' },
      invoice,
      finding: detected,
    })));

    const generated = invokeRepro(runDirectory);
    assert.equal(generated.status, 0, generated.stderr);
    const testFile = generated.stdout.trim();
    assert.match(testFile, /finding-00001\.test\.cjs$/);
    const emitted = fs.readFileSync(testFile, 'utf8');
    assert.match(emitted, /tests\/fixtures\/repro-fake-adapter\.mjs/);
    assert.doesNotMatch(emitted, new RegExp(root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

    const redEnv = { ...process.env };
    delete redEnv.GSTPROOF_FAKE_FIXED;
    delete redEnv.NODE_TEST_CONTEXT;
    const beforeFix = spawnSync(process.execPath, ['--test', testFile], {
      cwd: root, env: redEnv, encoding: 'utf8',
    });
    assert.equal(beforeFix.status, 1, beforeFix.stderr + beforeFix.stdout);

    const afterFix = runGenerated(testFile, { GSTPROOF_ROOT: root, GSTPROOF_FAKE_FIXED: '1' });
    assert.equal(afterFix.status, 0, afterFix.stderr + afterFix.stdout);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('JSON-only repro is clearly a stored-input detection replay and omits machine-specific paths', () => {
  const tempRoot = fs.mkdtempSync(path.join(root, '.tmp-gstproof replay '));
  try {
    const runDirectory = path.join(tempRoot, 'json run');
    fs.mkdirSync(runDirectory, { recursive: true });
    const invoice = doubleDiscountInvoice();
    const checked = checkInvoice(invoice);
    const finding = checked.findings.find((item) => item.ruleId === 'IRP-2189');
    finding.id = 'finding-00001';
    fs.writeFileSync(path.join(runDirectory, 'run.json'), JSON.stringify(makeFindingRun({
      inputFile: '/private/machine/path/einvoice.json',
      input: invoice,
      invoice: checked.invoice,
      finding,
    })));

    const generated = invokeRepro(runDirectory);
    assert.equal(generated.status, 0, generated.stderr);
    const testFile = generated.stdout.trim();
    const contents = fs.readFileSync(testFile, 'utf8');
    assert.match(contents, /Stored-input detection replay, not a target-fix regression/);
    assert.doesNotMatch(contents, /\/private\/machine\/path/);
    const replay = runGenerated(testFile, { GSTPROOF_ROOT: root });
    assert.equal(replay.status, 0, replay.stderr + replay.stdout);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('repro rejects rounding-note selection and incomplete adapter metadata', () => {
  const tempRoot = fs.mkdtempSync(path.join(root, '.tmp-gstproof invalid repro '));
  try {
    const runDirectory = path.join(tempRoot, 'rounding run');
    fs.mkdirSync(runDirectory, { recursive: true });
    const finding = { id: 'finding-00001', ruleId: 'IRP-2189', field: 'ValDtls.TotInvVal', severity: 'rounding note' };
    fs.writeFileSync(path.join(runDirectory, 'run.json'), JSON.stringify(makeFindingRun({
      input: {}, invoice: {}, finding,
    })));
    const rounding = invokeRepro(runDirectory);
    assert.equal(rounding.status, 2);
    assert.match(rounding.stderr, /Cannot generate a fix regression from a rounding note/);

    const adapterRun = makeFindingRun({ adapter: 'Adapter without source', input: {}, invoice: {},
      finding: { ...finding, severity: 'error' } });
    fs.writeFileSync(path.join(runDirectory, 'run.json'), JSON.stringify(adapterRun));
    const missingAdapter = invokeRepro(runDirectory);
    assert.equal(missingAdapter.status, 2);
    assert.match(missingAdapter.stderr, /no adapterFile/);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
