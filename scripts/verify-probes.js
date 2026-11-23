#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { checkInvoice } = require('../src/engine');
const { asJson, asMarkdown } = require('../src/report');
const probes = require('../fixtures/probe-cases');

const root = path.resolve(__dirname, '..');
const runRoot = path.join(root, 'runs/probe-exit');

async function verifyOne(name, adapterFile, input, expectation) {
  const adapter = require(path.join(root, adapterFile));
  const prepared = adapter.prepareInput ? adapter.prepareInput(input) : input;
  const output = await adapter.run(prepared);
  const checked = checkInvoice(output, {
    expectedPlaceOfSupply: prepared.expectedPlaceOfSupply,
    discountTreatment: 'pre-supply',
    source: `${adapter.name} @ ${adapter.pin}`,
  });
  const row = { caseId: input.caseId, input: prepared, invoice: checked.invoice, findings: checked.findings };
  row.findings.forEach((finding, index) => { finding.id = `finding-${String(index + 1).padStart(5, '0')}`; });
  const matched = expectation(row);
  assert.ok(matched, `${name} did not reproduce its expected engine result`);
  const errors = row.findings.filter((finding) => finding.severity === 'error').length;
  const notes = row.findings.filter((finding) => finding.severity === 'rounding note').length;
  const run = { tool: 'gstproof', adapter: adapter.name, adapterFile, pin: adapter.pin, seed: null,
    cases: [row], summary: { errors, roundingNotes: notes, cleanCases: errors === 0 ? 1 : 0 },
    exitCheck: 'pass' };
  const directory = path.join(runRoot, name);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'run.json'), asJson(run));
  fs.writeFileSync(path.join(directory, 'report.md'), asMarkdown(run));
  return { name, adapter: adapter.name, pin: adapter.pin, caseId: row.caseId, errors, roundingNotes: notes,
    findings: row.findings.map(({ ruleId, field, expected, actual, difference, severity }) =>
      ({ ruleId, field, expected, actual, difference, severity })) };
}

async function main() {
  const results = [
    await verifyOne('rsam', './adapters/rsam.js', probes.rsamDiscount, (row) =>
      row.findings.some((finding) => finding.ruleId === 'GST-CALCULATION-AFTER-DISCOUNT'
        && finding.field === 'totals.total' && finding.expected === 1062 && finding.actual === 1080
        && finding.difference === 18)),
    await verifyOne('twinntechies-2189', './adapters/twinntechies.js', probes.twinnDiscount, (row) =>
      row.findings.some((finding) => finding.ruleId === 'IRP-2189' && finding.expected === 962
        && finding.actual === 1062 && finding.difference === 100)),
    await verifyOne('twinntechies-pos', './adapters/twinntechies.js', probes.twinnPlaceOfSupply, (row) =>
      row.findings.some((finding) => finding.ruleId === 'IGST-7-8/IRP-2172-2174'
        && finding.field === 'BuyerDtls.Pos' && finding.expected === '29' && finding.actual === '27')
        && !row.findings.some((finding) => finding.ruleId === 'IRP-2174')),
    await verifyOne('free-gst-clean', './adapters/free-gst.js', probes.freeGstClean, (row) =>
      row.findings.length === 0 && row.invoice.items[0].taxable === 100 && row.invoice.items[0].igst === 5
        && row.invoice.totals.total === 105),
  ];
  const summary = ['# Phase 1 probe exit check', '',
    'Synthetic invoices only. These runs exercised pinned target source through local adapters and the rule engine.', '',
    '| Probe | Target commit | Findings above tolerance | Key result | Status |',
    '| --- | --- | ---: | --- | --- |',
    ...results.map((result) => `| ${result.name} | \`${result.pin}\` | ${result.errors} | ${result.findings.map((finding) => `${finding.field}: ${finding.expected} → ${finding.actual} (${finding.difference ?? 'n/a'})`).join('; ') || 'no findings'} | pass |`),
    '', 'Full case inputs and findings are in the corresponding `run.json` files.', ''];
  fs.writeFileSync(path.join(runRoot, 'summary.md'), summary.join('\n'));
  process.stdout.write(`${results.map((result) => `${result.name}: ${result.errors} findings, pass`).join('\n')}\n`);
}

main().catch((error) => {
  process.stderr.write(`probe exit check failed: ${error.message}\n`);
  process.exitCode = 1;
});
