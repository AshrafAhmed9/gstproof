'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');

const PIN = 'a550d9ee6c4c9618833e091d08d048066bafb30c';
const root = process.env.GSTCHECK_FREE_GST_ROOT || path.resolve(__dirname, '../.local/probe-a/Free-GST-Billing-Software');
let functions;

async function loadSource() {
  if (functions) return functions;
  const actual = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (actual !== PIN) throw new Error(`Free-GST adapter expected commit ${PIN}, found ${actual}`);
  const utils = await import(pathToFileURL(path.join(root, 'src/utils.js')));
  const eInvoice = await import(pathToFileURL(path.join(root, 'src/utils/einvoice.js')));
  functions = { computeInvoiceTotals: utils.computeInvoiceTotals, buildEInvoice: eInvoice.buildEInvoice,
    gstinChecksumOk: utils.gstinChecksumOk };
  return functions;
}

async function run(input) {
  const utils = await loadSource();
  const { computeInvoiceTotals, buildEInvoice } = utils;
  const items = input.items.map((item) => ({ name: item.description, hsn: '8504', unit: 'pcs',
    quantity: item.quantity, rate: item.rate, taxPercent: item.gstRate, cessPercent: 0 }));
  const stateNames = { '27': 'Maharashtra', '29': 'Karnataka', '07': 'Delhi', '09': 'Uttar Pradesh' };
  const checksumGstin = (state, pan) => {
    const base = `${state}${pan}1Z`;
    for (const suffix of '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
      const candidate = base + suffix;
      if (utils.gstinChecksumOk(candidate)) return candidate;
    }
    throw new Error(`No synthetic checksum candidate for state ${state}`);
  };
  const profile = { country: 'India', state: stateNames[input.supplierState],
    gstin: checksumGstin(input.supplierState, 'ABCDE1234F'), businessName: 'Synthetic Seller',
    address: '123 Example Road', city: 'Mumbai', pincode: '400001' };
  const buyer = { state: stateNames[input.placeOfSupply],
    gstin: checksumGstin(input.placeOfSupply, 'BCDEF1234F'), name: 'Synthetic Buyer', address: '456 Example Road',
    city: input.placeOfSupply === '07' ? 'Delhi' : 'Mumbai', pincode: input.placeOfSupply === '07' ? '110001' : '400001' };
  const invoiceOptions = { showGST: true, showRoundOff: true, invoiceDiscountBeforeGst: true,
    invoiceDiscountType: 'fixed', invoiceDiscountValue: input.invoiceDiscount || 0 };
  const taxInclusive = input.taxInclusive === true;
  const options = { items, profile, client: buyer, showGST: true, taxInclusive, invoiceOptions };
  const totals = computeInvoiceTotals(options);
  const bill = { invoiceType: 'tax-invoice', invoiceNumber: 'TEST-1', invoiceDate: '2026-11-20',
    data: { profile, client: buyer, items, details: { placeOfSupply: buyer.state }, totals,
      taxInclusive, invoiceOptions } };
  const exported = buildEInvoice(bill);
  if (exported.errors?.length) throw new Error(`Free-GST e-invoice export returned errors: ${exported.errors.join('; ')}`);
  if (!exported.doc) throw new Error('Free-GST e-invoice export returned no document.');
  return exported.doc;
}

function prepareInput(input) {
  return { ...input, expectedPlaceOfSupply: input.placeOfSupply, invoiceDiscount: 0, discount: { amount: 0, treatment: 'pre-supply' },
    items: input.items.map((item) => ({ ...item, discount: 0 })) };
}

module.exports = { name: 'Free-GST-Billing-Software', pin: PIN, prepareInput, run };
