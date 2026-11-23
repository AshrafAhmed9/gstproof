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
      const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file], {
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
    const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file], {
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
    const result = spawnSync(process.execPath, ['src/cli.js', 'check-json', file], {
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
