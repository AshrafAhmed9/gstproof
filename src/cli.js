#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { checkInvoice } = require('./engine');
const { generateCases } = require('../fixtures/generate');
const { asJson, asMarkdown, asHtml } = require('./report');

function parseFlags(args) {
  const values = {};
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index];
    if (!value.startsWith('--')) continue;
    const key = value.slice(2);
    if (key === 'html' || key === 'json') values[key] = true;
    else if (key === 'help') values.help = true;
    else if (args[index + 1] && !args[index + 1].startsWith('--')) values[key] = args[++index];
    else throw new Error(`Missing value for --${key}`);
  }
  return values;
}

async function loadAdapter(specifier) {
  const file = path.resolve(specifier);
  if (!fs.existsSync(file)) throw new Error(`Adapter not found: ${file}`);
  const imported = await import(pathToFileURL(file));
  return imported.default || imported;
}

function summarize(cases) {
  const findings = cases.flatMap((item) => item.findings);
  return {
    errors: findings.filter((finding) => finding.severity === 'error').length,
    roundingNotes: findings.filter((finding) => finding.severity === 'rounding note').length,
    cleanCases: cases.filter((item) => item.findings.every((finding) => finding.severity !== 'error')).length,
  };
}

function addFindingIds(cases) {
  let nextId = 1;
  for (const row of cases) for (const finding of row.findings) finding.id = `finding-${String(nextId++).padStart(5, '0')}`;
}

async function checkWithAdapter(flags) {
  if (!flags.adapter) throw new Error('check requires --adapter <file>');
  const count = parseCount(flags.cases ?? 5000);
  const seed = parseCount(flags.seed ?? 1);
  const adapter = await loadAdapter(flags.adapter);
  if (typeof adapter.run !== 'function') throw new Error('Adapter must export run(input).');
  const generated = generateCases(count, seed);
  const rows = [];
  for (const unprepared of generated) {
    const input = adapter.prepareInput ? adapter.prepareInput(unprepared) : unprepared;
    const output = await adapter.run(input);
    const checked = checkInvoice(output, {
      expectedPlaceOfSupply: input.expectedPlaceOfSupply,
      discountTreatment: 'pre-supply',
      source: `${adapter.name} @ ${adapter.pin}`,
    });
    rows.push({ caseId: input.caseId, input, invoice: checked.invoice, findings: checked.findings });
  }
  addFindingIds(rows);
  const run = {
    tool: 'gstproof',
    adapter: adapter.name || path.basename(flags.adapter),
    adapterFile: flags.adapter,
    pin: adapter.pin || null,
    seed,
    cases: rows,
    summary: summarize(rows),
  };
  saveRun(run, flags.out);
  printSummary(run);
  process.exitCode = run.summary.errors > 0 ? 1 : 0;
}

function checkJson(file, flags) {
  const expectedPos = flags['expected-pos'];
  if (expectedPos !== undefined && !/^(0[1-9]|[12][0-9]|3[0-8]|96|97)$/.test(expectedPos)) {
    throw new Error('--expected-pos must be a two-digit state or territory code (01–38, 96 or 97).');
  }
  const input = JSON.parse(fs.readFileSync(file, 'utf8'));
  const payload = input?.doc && !input?.ItemList ? input.doc : input;
  validateCheckJsonPayload(payload);
  const checked = checkInvoice(payload, { source: path.resolve(file), expectedPlaceOfSupply: expectedPos });
  const rows = [{ caseId: path.basename(file), input: payload, invoice: checked.invoice, findings: checked.findings }];
  addFindingIds(rows);
  const run = { tool: 'gstproof', adapter: null, inputFile: path.resolve(file), pin: null, seed: null,
    cases: rows, summary: summarize(rows) };
  if (expectedPos !== undefined) run.expectedPlaceOfSupply = expectedPos;
  if (flags.out) saveRun(run, flags.out);
  process.stdout.write(flags.json ? asJson(run) : asText(run));
  process.exitCode = run.summary.errors > 0 ? 1 : 0;
}

function validateCheckJsonPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)
    || !Array.isArray(payload.ItemList) || payload.ItemList.length === 0
    || !payload.ValDtls || typeof payload.ValDtls !== 'object' || Array.isArray(payload.ValDtls)) {
    throw new Error('Unsupported input. Supply an e-invoice object with a non-empty ItemList and ValDtls, or a wrapper with that object in doc.');
  }
  const numeric = (value) => value !== null && value !== '' && Number.isFinite(Number(value));
  const requiredLineFields = ['TotAmt', 'AssAmt', 'GstRt', 'TotItemVal'];
  if (!payload.SellerDtls?.Stcd || !payload.BuyerDtls?.Pos || !numeric(payload.ValDtls.TotInvVal)
    || payload.ItemList.some((line) => !line || typeof line !== 'object'
      || requiredLineFields.some((field) => !numeric(line[field])))) {
    throw new Error('Unsupported or incomplete invoice. SellerDtls.Stcd, BuyerDtls.Pos, ValDtls.TotInvVal and each line’s TotAmt, AssAmt, GstRt and TotItemVal are required for these checks.');
  }
}

function saveRun(run, outDir) {
  if (!outDir) return;
  const directory = path.resolve(outDir);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'run.json'), asJson(run));
  fs.writeFileSync(path.join(directory, 'report.md'), asMarkdown(run));
}

function asText(run) {
  const lines = [`GSTProof: ${run.summary.errors} findings above tolerance, ${run.summary.roundingNotes} rounding notes`];
  const format = (value, field) => {
    if (value == null) return '—';
    if (typeof value !== 'number') return Array.isArray(value) ? value.join(', ') : String(value);
    if (/\.(Qty|GstRt)$/.test(field)) return `${value}${field.endsWith('.GstRt') ? '%' : ''}`;
    return `₹${value.toFixed(2)}`;
  };
  for (const finding of run.cases.flatMap((row) => row.findings)) {
    lines.push(`\n${finding.severity.toUpperCase()} · ${finding.ruleId} · ${finding.field}`,
      finding.message, `  Expected: ${format(finding.expected, finding.field)}  Actual: ${format(finding.actual, finding.field)}  Delta: ${format(finding.difference, finding.field)}`);
  }
  return lines.join('\n') + '\n';
}

function printSummary(run) {
  process.stdout.write(`${run.adapter}: ${run.cases.length} cases, ${run.summary.errors} findings above tolerance, ${run.summary.roundingNotes} rounding notes, ${run.summary.cleanCases} clean\n`);
}

function buildRepro(runDirectory, findingId) {
  if (!/^[A-Za-z0-9._-]+$/.test(findingId)) throw new Error('Finding ID may contain only letters, numbers, dot, underscore or hyphen.');
  const runFile = path.join(path.resolve(runDirectory), 'run.json');
  const run = JSON.parse(fs.readFileSync(runFile, 'utf8'));
  const target = run.cases.flatMap((row) => row.findings.map((finding) => ({ row, finding })))
    .find(({ finding }) => finding.id === findingId);
  if (!target) throw new Error(`Finding not found: ${findingId}`);
  if (target.finding.severity !== 'error') {
    throw new Error(`Cannot generate a fix regression from a ${target.finding.severity || 'non-error'} finding; select a finding above tolerance.`);
  }
  const directory = path.join(path.dirname(runFile), 'repro');
  const checkerRoot = path.resolve(__dirname, '..');
  const filename = `${findingId}.test.cjs`;
  const testFile = path.join(directory, filename);
  let content;

  if (run.adapter || run.adapterFile) {
    if (!run.adapterFile) throw new Error('Adapter run metadata is incomplete: run.json has no adapterFile.');
    if (target.row.input === undefined) throw new Error('Adapter run case has no saved original input to rerun.');
    const adapterFile = resolvePortableAdapterFile(run.adapterFile, checkerRoot);
    const relativeRoot = path.relative(directory, checkerRoot) || '.';
    content = adapterReproContent({ run, target, adapterFile, relativeRoot });
  } else {
    if (target.row.input === undefined) throw new Error('JSON-only run has no saved original input to replay.');
    const relativeRoot = path.relative(directory, checkerRoot) || '.';
    content = jsonDetectionReproContent({ run, target, relativeRoot });
  }

  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(testFile, content);
  process.stdout.write(`${testFile}\n`);
}

function resolvePortableAdapterFile(specifier, checkerRoot) {
  if (typeof specifier !== 'string' || specifier.length === 0) {
    throw new Error('Adapter run metadata has no usable adapterFile.');
  }
  const candidates = [path.resolve(specifier), path.resolve(checkerRoot, specifier)];
  const adapterPath = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!adapterPath) throw new Error(`Adapter source cannot be resolved: ${specifier}. Set GSTPROOF_ROOT to the checker checkout and keep the adapter under that checkout.`);
  const relative = path.relative(checkerRoot, adapterPath);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Adapter source is outside the checker checkout and cannot be emitted portably: ${specifier}.`);
  }
  return relative.split(path.sep).join('/');
}

function adapterReproContent({ run, target, adapterFile, relativeRoot }) {
  const serializedInput = JSON.stringify(target.row.input, null, 2);
  const { ruleId, field, id } = target.finding;
  if (!ruleId || !field) throw new Error('Selected finding has no ruleId or field to match in the regression test.');
  const caseId = target.row.caseId || 'saved case';
  return `'use strict';

// Target-fix regression: rerun the saved input through the target adapter.
// In this checker checkout the relative root works directly. If copied to a
// target repository, set GSTPROOF_ROOT to this checker checkout. Also set the
// adapter's existing GSTCHECK_*_ROOT variable to the target checkout being tested.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const moduleApi = require('node:module');

const checkerRoot = path.resolve(process.env.GSTPROOF_ROOT || path.join(__dirname, ${JSON.stringify(relativeRoot)}));
const adapterFile = path.resolve(checkerRoot, ${JSON.stringify(adapterFile)});
const input = ${serializedInput};
const targetRule = ${JSON.stringify(ruleId)};
const targetField = ${JSON.stringify(field)};
const caseId = ${JSON.stringify(caseId)};

// Some adapters load upstream TypeScript with extensionless relative imports.
if (typeof moduleApi.registerHooks === 'function') {
  moduleApi.registerHooks({ resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context); } catch (error) {
      if (specifier.startsWith('.') && !/\\.(?:mjs|cjs|js|ts)$/.test(specifier)) {
        for (const extension of ['.ts', '.js']) {
          try { return nextResolve(specifier + extension, context); } catch {}
        }
      }
      throw error;
    }
  } });
} else {
  moduleApi.register(pathToFileURL(path.join(checkerRoot, 'src/ts-extension-loader.mjs')),
    pathToFileURL(checkerRoot + path.sep));
}

test(${JSON.stringify(`fix removes ${ruleId} at ${field} for ${caseId} (finding ${id})`)}, async () => {
const imported = await import(pathToFileURL(adapterFile));
const adapter = imported.default || imported;
assert.equal(typeof adapter.run, 'function', 'Adapter metadata resolved to a module without run(input)');
  const output = await adapter.run(input);
assert.ok(output && typeof output === 'object' && !Array.isArray(output), 'Adapter returned no usable invoice object');
  const { checkInvoice } = require(path.join(checkerRoot, 'src/engine'));
  const context = {
    discountTreatment: 'pre-supply',
    source: String(adapter.name || ${JSON.stringify(run.adapter || 'adapter')}) + ' @ '
      + String(adapter.pin || ${JSON.stringify(run.pin || 'unpinned')}),
  };
  if (input.expectedPlaceOfSupply != null) context.expectedPlaceOfSupply = input.expectedPlaceOfSupply;
  const result = checkInvoice(output, context);
  const savedItemCount = Array.isArray(${JSON.stringify(target.row.invoice?.items || [])})
    ? ${JSON.stringify(target.row.invoice?.items?.length || 0)} : 0;
  if (savedItemCount > 0 && result.invoice.items.length === 0) {
    throw new Error('Adapter returned zero normalized items for a saved case with ' + savedItemCount + ' items');
  }
  const remains = result.findings.some((finding) => finding.ruleId === targetRule
    && finding.field === targetField && finding.severity === 'error');
  assert.equal(remains, false, caseId + ': ' + targetRule + ' still reports ' + targetField + ' above tolerance');
});
`;
}

function jsonDetectionReproContent({ run, target, relativeRoot }) {
  const inputName = path.basename(run.inputFile || target.row.caseId || 'invoice.json');
  const { ruleId, field, id } = target.finding;
  if (!ruleId || !field) throw new Error('Selected finding has no ruleId or field to match in the replay test.');
  const caseId = target.row.caseId || inputName;
  return `'use strict';

// Stored-input detection replay, not a target-fix regression: this run has no
// adapter that can regenerate the invoice. It proves the original finding is
// still detected from the saved raw JSON. Edit the embedded input to replay a fix.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const checkerRoot = path.resolve(process.env.GSTPROOF_ROOT || path.join(__dirname, ${JSON.stringify(relativeRoot)}));
const { checkInvoice } = require(path.join(checkerRoot, 'src/engine'));
const invoice = ${JSON.stringify(target.row.input, null, 2)};
const targetRule = ${JSON.stringify(ruleId)};
const targetField = ${JSON.stringify(field)};
const caseId = ${JSON.stringify(caseId)};
const inputName = ${JSON.stringify(inputName)};

test(${JSON.stringify(`stored-input detection replay for ${inputName}: ${ruleId} at ${field} (finding ${id})`)}, () => {
  const source = 'stored input replay: ' + inputName;
  const result = checkInvoice(invoice, { source, expectedPlaceOfSupply: ${JSON.stringify(run.expectedPlaceOfSupply ?? null)} });
  const found = result.findings.some((finding) => finding.ruleId === targetRule
    && finding.field === targetField && finding.severity === 'error');
  assert.equal(found, true, caseId + ': original ' + targetRule + ' finding at ' + targetField + ' was not detected');
});
`;
}

function writeHtml(runDirectory) {
  const runFile = path.join(path.resolve(runDirectory), 'run.json');
  const run = JSON.parse(fs.readFileSync(runFile, 'utf8'));
  const destination = path.join(path.dirname(runFile), 'report.html');
  fs.writeFileSync(destination, asHtml(run));
  process.stdout.write(`${destination}\n`);
}

function parseCount(value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error(`Expected a non-negative integer, got ${value}`);
  return parsed;
}

function help() {
  process.stdout.write('GSTProof local invoice checker\n\n'
    + '  node src/cli.js check --adapter adapters/rsam.js --cases 5000 --seed 1 --out runs/rsam\n'
    + '  node src/cli.js check-json path/to/einvoice.json [--json] [--expected-pos 29] [--out directory]\n'
    + '  node src/cli.js repro runs/rsam --finding finding-00001\n'
    + '  node src/cli.js report runs/rsam --html\n');
}

async function main(argv) {
  if (argv.length === 1 && argv[0] === '--help') return help();
  const [command, ...args] = argv;
  const flags = parseFlags(args);
  if (flags.help || !command) return help();
  if (command === 'check') return checkWithAdapter(flags);
  if (command === 'check-json') {
    if (!args[0] || args[0].startsWith('--')) throw new Error('check-json requires a JSON file path');
    return checkJson(args[0], flags);
  }
  if (command === 'repro') {
    if (!args[0] || !flags.finding) throw new Error('repro requires a run directory and --finding <id>');
    return buildRepro(args[0], flags.finding);
  }
  if (command === 'report') {
    if (!args[0] || !flags.html) throw new Error('report requires a run directory and --html');
    return writeHtml(args[0]);
  }
  throw new Error(`Unknown command: ${command}`);
}

main(process.argv.slice(2)).catch((error) => {
  process.stderr.write(`gstproof: ${error.message}\n`);
  process.exitCode = 2;
});
