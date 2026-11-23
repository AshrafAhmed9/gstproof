'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');

const PIN = '970efb5df48788f97548fca8baf3619849973a4e';
const root = process.env.GSTCHECK_TWINNTECHIES_ROOT || path.resolve(__dirname, '../.local/extended-billing/new/twinntechies');
let functions;

async function loadSource() {
  if (functions) return functions;
  const actual = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (actual !== PIN) throw new Error(`Twinntechies adapter expected commit ${PIN}, found ${actual}`);
  const tax = await import(pathToFileURL(path.join(root, 'src/tax.ts')));
  const einvoice = await import(pathToFileURL(path.join(root, 'src/einvoice.ts')));
  functions = { computeInvoice: tax.computeInvoice, toEInvoiceJSON: einvoice.toEInvoiceJSON };
  return functions;
}

async function run(input) {
  const { computeInvoice, toEInvoiceJSON } = await loadSource();
  const party = (stateCode, gstin, city, pincode) => ({
    name: 'Synthetic Business', gstin, stateCode,
    address: { line1: 'Test Road', city, state: stateCode === '27' ? 'Maharashtra' : 'Karnataka', pincode },
  });
  const source = {
    meta: { invoiceNumber: 'TEST-1', invoiceDate: '2026-11-20', placeOfSupply: input.expectedPlaceOfSupply,
      documentType: 'INV' },
    seller: party(input.supplierState, `${input.supplierState}AAAAA0000A1Z2`, 'Mumbai', '400001'),
    buyer: party(input.buyerState, `${input.buyerState}BBBBB0000B1ZT`,
      input.buyerState === '27' ? 'Mumbai' : 'Bengaluru', input.buyerState === '27' ? '400001' : '560001'),
    items: input.items.map((item) => ({ description: item.description, hsn: '8504', quantity: item.quantity,
      unit: 'NOS', rate: item.rate, gstRate: item.gstRate, discount: item.discount, cess: item.cess || 0 })),
  };
  const computed = computeInvoice(source);
  return toEInvoiceJSON(computed);
}

module.exports = { name: '@twin.techies/gst-invoice', pin: PIN, run };
