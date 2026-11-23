import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = process.env.GSTFIX_TARGET_ROOT
  ? path.resolve(process.env.GSTFIX_TARGET_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = path.join(root, 'client/src/pages/invoice-generator.tsx');

function runTargetCalculation(input) {
  const source = fs.readFileSync(sourcePath, 'utf8');
  const start = source.indexOf('  const calculations = useMemo(() => {');
  const end = source.indexOf('  const createInvoiceMutation');
  assert.notEqual(start, -1, 'target calculation entry must exist');
  assert.notEqual(end, -1, 'target calculation block must end before mutation setup');
  const code = source.slice(start, end);
  assert.ok(code.includes('return { subtotal, cgst') || code.includes('return { subtotal, discountApplied'));
  const executable = `${code
    .replace('const rateGroups = new Map<number, { taxable: number; gst: number }>();', 'const rateGroups = new Map();')
    .replace('const gstBreakup: GSTBreakupItem[] = [];', 'const gstBreakup = [];')}\nresult = calculations;`;
  const items = input.items.map((item) => ({
    price: item.rate,
    quantity: item.quantity,
    gstRate: item.gstRate,
    gstAmount: item.rate * item.quantity * item.gstRate / 100,
    total: item.rate * item.quantity * (1 + item.gstRate / 100),
  }));
  const context = {
    items,
    discount: input.discount,
    selectedCustomer: { gstin: `${input.buyerState}BBBBB0000B1ZT` },
    settings: { gstin: `${input.supplierState}AAAAA0000A1Z2` },
    useMemo: (callback) => callback(),
    result: null,
  };
  vm.runInNewContext(executable, context, { timeout: 1000, filename: sourcePath });
  return context.result;
}

test('a ₹100 pre-supply discount on ₹1,000 at 18% reduces taxable value and tax', () => {
  const result = runTargetCalculation({
    supplierState: '27', buyerState: '27', discount: 100,
    items: [{ rate: 1000, quantity: 1, gstRate: 18 }],
  });

  assert.equal(result.gstBreakup[0].taxableValue, 900);
  assert.equal(result.discountApplied, 100);
  assert.equal(result.cgst, 81);
  assert.equal(result.sgst, 81);
  assert.equal(result.total, 1062);
  assert.equal(result.items[0].discountAmount, 100);
  assert.equal(result.items[0].gstAmount, 162);
  assert.equal(result.items[0].total, 1062);
  const source = fs.readFileSync(sourcePath, 'utf8');
  assert.ok(source.includes('items: JSON.stringify(calculations.items)'));
  assert.ok(source.includes('discount: calculations.discountApplied'));
});

test('an undiscounted invoice keeps its original tax calculation', () => {
  const result = runTargetCalculation({
    supplierState: '27', buyerState: '27', discount: 0,
    items: [{ rate: 1000, quantity: 1, gstRate: 18 }],
  });

  assert.equal(result.gstBreakup[0].taxableValue, 1000);
  assert.equal(result.cgst, 90);
  assert.equal(result.sgst, 90);
  assert.equal(result.total, 1180);
});
