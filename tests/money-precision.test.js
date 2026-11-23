'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkInvoice } = require('../src/engine');

function halfPaisaIntraInvoice({ cgstHeader = 21.525, total = 904.05, discount = 0 } = {}) {
  return {
    kind: 'e-invoice',
    SellerDtls: { Gstin: '27AAAAA0000A1Z2', Stcd: '27' },
    BuyerDtls: { Gstin: '27BBBBB0000B1Z3', Stcd: '27', Pos: '27' },
    TranDtls: { SupTyp: 'B2B', IgstOnIntra: 'N' },
    DocDtls: { Typ: 'INV' },
    ItemList: [{ SlNo: '1', Qty: 3, Unit: 'NOS', TotAmt: 861, Discount: 0, AssAmt: 861,
      GstRt: 5, IgstAmt: 0, CgstAmt: 21.525, SgstAmt: 21.525, CesAmt: 0,
      StateCesAmt: 0, OthChrg: 0, TotItemVal: 904.05 }],
    ValDtls: { AssVal: 861, CgstVal: cgstHeader, SgstVal: 21.525, IgstVal: 0,
      CesVal: 0, StCesVal: 0, Discount: discount, OthChrg: 0, RndOffAmt: 0, TotInvVal: total },
  };
}

test('matching half-paisa line and header tax values reconcile in displayed paise', () => {
  const findings = checkInvoice(halfPaisaIntraInvoice()).findings;
  assert.equal(findings.some((finding) => ['IRP-2183', 'IRP-2184'].includes(finding.ruleId)), false);
  assert.ok(findings.some((finding) => finding.ruleId === 'IRP-2234' && finding.severity === 'rounding note'));
});

test('a material header tax mismatch remains an IRP reconciliation error', () => {
  const findings = checkInvoice(halfPaisaIntraInvoice({ cgstHeader: 22.535 })).findings;
  const mismatch = findings.find((finding) => finding.ruleId === 'IRP-2184');
  assert.ok(mismatch);
  assert.equal(mismatch.severity, 'error');
  assert.equal(mismatch.difference, 1.01);
});

test('discounted total comparison reports one-paisa differences as notes and keeps material errors', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27',
    discount: { amount: 6.5, treatment: 'pre-supply' },
    items: [{ gross: 65, discount: 0, taxable: 65, taxRate: 5,
      cgst: 1.4625, sgst: 1.4625, igst: 0 }],
    totals: { taxable: 58.5, cgst: 1.4625, sgst: 1.4625, igst: 0, total: 61.425, roundOff: 0 },
  };
  let findings = checkInvoice(invoice).findings;
  const onePaisa = findings.find((finding) => finding.ruleId === 'GST-CALCULATION-AFTER-DISCOUNT'
    && finding.field === 'totals.total');
  assert.ok(onePaisa);
  assert.equal(onePaisa.expected, 61.44);
  assert.equal(onePaisa.actual, 61.43);
  assert.equal(onePaisa.difference, -0.01);
  assert.equal(onePaisa.severity, 'rounding note');

  invoice.totals.total = 61.40;
  findings = checkInvoice(invoice).findings;
  assert.ok(findings.some((finding) => finding.ruleId === 'GST-CALCULATION-AFTER-DISCOUNT'
    && finding.field === 'totals.total' && finding.severity === 'error'));
});
