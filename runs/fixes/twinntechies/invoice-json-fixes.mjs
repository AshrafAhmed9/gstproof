import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const targetRoot = process.env.GSTFIX_TARGET_ROOT
  ? path.resolve(process.env.GSTFIX_TARGET_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { computeInvoice } = await import(pathToFileURL(path.join(targetRoot, 'src/tax.ts')));
const { toEInvoiceJSON } = await import(pathToFileURL(path.join(targetRoot, 'src/einvoice.ts')));

const party = (stateCode, city) => ({
  name: 'Synthetic Party',
  gstin: `${stateCode}AAAAA0000A1Z2`,
  stateCode,
  address: { line1: 'Synthetic Road', city, state: 'Synthetic State', pincode: '000000' },
});

function createInput({ supplierState = '27', buyerState = '27', placeOfSupply = buyerState, discount = 0 } = {}) {
  return {
    meta: { invoiceNumber: 'SYNTHETIC-1', invoiceDate: '2026-11-23', placeOfSupply, documentType: 'INV' },
    seller: party(supplierState, 'Synthetic City'),
    buyer: party(buyerState, 'Synthetic City'),
    items: [{ description: 'Synthetic goods', hsn: '8504', quantity: 1, rate: 1000, gstRate: 18, discount }],
  };
}

test('line discount is not subtracted a second time in e-invoice ValDtls', () => {
  const json = toEInvoiceJSON(computeInvoice(createInput({ discount: 100 })));

  assert.equal(json.ItemList[0].AssAmt, 900);
  assert.equal(json.ItemList[0].TotItemVal, 1062);
  assert.equal(json.ValDtls.Discount, 0);
  assert.equal(json.ValDtls.TotInvVal, 1062);
});

test('explicit place of supply drives tax heads and exported POS', () => {
  const json = toEInvoiceJSON(computeInvoice(createInput({ placeOfSupply: '29' })));

  assert.equal(json.BuyerDtls.Pos, '29');
  assert.equal(json.ItemList[0].CgstAmt, 0);
  assert.equal(json.ItemList[0].SgstAmt, 0);
  assert.equal(json.ItemList[0].IgstAmt, 180);
  assert.equal(json.ValDtls.IgstVal, 180);
});

test('buyer state remains the default place of supply when no override is supplied', () => {
  const json = toEInvoiceJSON(computeInvoice(createInput({ supplierState: '27', buyerState: '29' })));

  assert.equal(json.BuyerDtls.Pos, '29');
  assert.equal(json.ItemList[0].IgstAmt, 180);
  assert.equal(json.ValDtls.TotInvVal, 1180);
});
