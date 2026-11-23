'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');
const { execFileSync } = require('node:child_process');

const PIN = '92371194be55314a9bc30d78b82ef89e68e2746f';
const root = process.env.GSTCHECK_RSAM_ROOT || path.resolve(__dirname, '../.local/extended-billing/new/rsam');
let sourceFns;

function assertPinned() {
  const actual = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (actual !== PIN) throw new Error(`Rsam adapter expected commit ${PIN}, found ${actual}`);
}

function loadSource() {
  if (sourceFns) return sourceFns;
  assertPinned();
  const file = path.join(root, 'client/src/pages/invoice-generator.tsx');
  const text = fs.readFileSync(file, 'utf8');
  const add = text.slice(text.indexOf('  const addItem = () => {'), text.indexOf('  const removeItem ='));
  const calc = text.slice(text.indexOf('  const calculations = useMemo(() => {'), text.indexOf('  const createInvoiceMutation'));
  if (!add.includes('setItems([...items, newItem])')
    || (!calc.includes('return { subtotal, cgst') && !calc.includes('return { subtotal, discountApplied'))) {
    throw new Error('Rsam source anchors changed; adapter requires review.');
  }
  sourceFns = {
    add: stripTypeScriptTypes(`${add}\naddItem();`, { mode: 'strip' }),
    calc: stripTypeScriptTypes(`${calc}\nresult = calculations;`, { mode: 'strip' }),
  };
  return sourceFns;
}

function run(input) {
  const { add, calc } = loadSource();
  const commonContext = {
    selectedProductId: 'synthetic-product',
    products: input.items.map((item, index) => ({
      id: `synthetic-product-${index}`, name: item.description, itemCode: `S${index}`,
      hsnCode: '8504', retailPrice: item.rate, wholesalePrice: item.rate, gstRate: item.gstRate,
    })),
    quantity: 1,
    priceMode: 'retail',
    toast: () => { throw new Error('Unexpected product validation toast'); },
    setSelectedProductId: () => {},
    setQuantity: () => {},
    discount: input.invoiceDiscount || 0,
    selectedCustomer: { gstin: `${input.buyerState}BBBBB0000B1ZT` },
    settings: { gstin: `${input.supplierState}AAAAA0000A1Z2` },
  };

  let items = [];
  input.items.forEach((item, index) => {
    const context = { ...commonContext, items, selectedProductId: `synthetic-product-${index}`,
      quantity: item.quantity, setItems: (next) => { context.items = next; } };
    vm.runInNewContext(add, context, { timeout: 1000 });
    items = context.items;
  });
  const context = { ...commonContext, items, useMemo: (callback) => callback(), result: null };
  vm.runInNewContext(calc, context, { timeout: 1000 });
  const result = context.result;
  const groups = result.gstBreakup;
  const grossByRate = new Map();
  input.items.forEach((item) => {
    const existing = grossByRate.get(item.gstRate) || 0;
    grossByRate.set(item.gstRate, existing + item.rate * item.quantity);
  });
  return {
    supplierState: input.supplierState,
    buyerState: input.buyerState,
    placeOfSupply: input.placeOfSupply,
    expectedPlaceOfSupply: input.expectedPlaceOfSupply,
    documentType: 'INV',
    discount: { amount: input.invoiceDiscount || 0, treatment: 'pre-supply' },
    items: groups.map((group, index) => {
      const gross = grossByRate.get(group.gstRate) ?? group.taxableValue;
      return {
        lineNo: String(index + 1), gross, discount: 0,
        taxable: group.taxableValue, taxRate: group.gstRate, cgst: group.cgst,
        sgst: group.sgst, igst: group.igst,
        total: group.taxableValue + group.cgst + group.sgst + group.igst,
      };
    }),
    totals: {
      taxable: groups.reduce((sum, item) => sum + item.taxableValue, 0),
      cgst: result.cgst, sgst: result.sgst, igst: result.igst,
      discount: input.invoiceDiscount || 0, roundOff: result.roundOff,
      total: result.total,
    },
  };
}

function prepareInput(input) {
  return { ...input, expectedPlaceOfSupply: input.buyerState };
}

module.exports = { name: 'Rsam GST Billing', pin: PIN, prepareInput, run };
