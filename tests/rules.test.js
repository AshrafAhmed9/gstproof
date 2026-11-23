'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkInvoice } = require('../src/engine');
const { cleanInvoice, doubleDiscountInvoice, withinToleranceInvoice } = require('../fixtures/edge-cases');

const findingsFor = (invoice, context) => checkInvoice(invoice, context).findings;
const has = (findings, ruleId, severity = 'error') => findings.some((finding) => finding.ruleId === ruleId && finding.severity === severity);

test('clean e-invoice passes offline checks', () => {
  assert.deepEqual(findingsFor(cleanInvoice()), []);
});

test('pre-supply discount on an app invoice reduces taxable value and tax calculation', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27',
    discount: { amount: 100, treatment: 'pre-supply' },
    items: [{ gross: 1000, discount: 0, taxable: 1000, taxRate: 18, cgst: 90, sgst: 90, igst: 0 }],
    totals: { taxable: 1000, cgst: 90, sgst: 90, igst: 0, total: 1080, roundOff: 0 },
  };
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'CGST-15(3)(a)'));
  assert.ok(has(findings, 'GST-CALCULATION-AFTER-DISCOUNT'));
  assert.ok(findings.some((finding) => finding.ruleId === 'GST-CALCULATION-AFTER-DISCOUNT'
    && finding.field === 'totals.total' && finding.expected === 1062 && finding.actual === 1080));
});

test('correct pre-supply discount calculation has no discount finding', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27',
    discount: { amount: 100, treatment: 'pre-supply' },
    items: [{ gross: 1000, discount: 0, taxable: 900, taxRate: 18, cgst: 81, sgst: 81, igst: 0 }],
    totals: { taxable: 900, cgst: 81, sgst: 81, igst: 0, total: 1062, roundOff: 0 },
  };
  const findings = findingsFor(invoice);
  assert.ok(!has(findings, 'CGST-15(3)(a)'));
  assert.ok(!has(findings, 'GST-CALCULATION-AFTER-DISCOUNT'));
});

test('tax heads follow the serialized place of supply', () => {
  const invoice = cleanInvoice();
  invoice.SellerDtls.Stcd = '27';
  invoice.BuyerDtls = { Gstin: '29BBBBB0000B1ZT', Stcd: '29', Pos: '29' };
  invoice.ItemList[0].GstRt = 18;
  invoice.ItemList[0].IgstAmt = 0;
  invoice.ItemList[0].CgstAmt = 9;
  invoice.ItemList[0].SgstAmt = 9;
  invoice.ItemList[0].TotItemVal = 118;
  invoice.ValDtls = { AssVal: 100, CgstVal: 9, SgstVal: 9, IgstVal: 0, CesVal: 0,
    StCesVal: 0, Discount: 0, OthChrg: 0, RndOffAmt: 0, TotInvVal: 118 };
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IGST-7-8/IRP-2172-2174'));
});

test('independent PoS context flags ignored override without claiming 2174 rejection', () => {
  const invoice = cleanInvoice();
  const findings = findingsFor(invoice, { expectedPlaceOfSupply: '29' });
  assert.ok(has(findings, 'IGST-7-8/IRP-2172-2174'));
  assert.ok(!findings.some((finding) => finding.ruleId === 'IRP-2174'));
});

test('serialized invoice discount repeated from line is explained by 2189', () => {
  const findings = findingsFor(doubleDiscountInvoice());
  assert.ok(has(findings, 'IRP-2189'));
  assert.ok(has(findings, 'IRP-2189-DISCOUNT-DOUBLE-COUNT'));
  const value = findings.find((finding) => finding.ruleId === 'IRP-2189');
  assert.equal(value.expected, 962);
  assert.equal(value.actual, 1062);
  assert.equal(value.difference, 100);
});

test('2189 signed tolerance accepts exactly plus or minus one and rejects beyond it', () => {
  for (const difference of [1, -1]) {
    const finding = findingsFor(withinToleranceInvoice(difference)).find((item) => item.ruleId === 'IRP-2189');
    assert.equal(finding.severity, 'rounding note');
    assert.equal(finding.difference, difference);
  }
  for (const difference of [1.01, -1.01]) {
    const finding = findingsFor(withinToleranceInvoice(difference)).find((item) => item.ruleId === 'IRP-2189');
    assert.equal(finding.severity, 'error');
  }
});

test('2194 line total tolerance accepts exactly plus or minus one and rejects beyond it', () => {
  const make = (amount) => {
    const invoice = cleanInvoice();
    invoice.ItemList[0].TotItemVal = amount;
    invoice.ValDtls.TotInvVal = amount;
    return invoice;
  };
  for (const amount of [106, 104]) {
    const finding = findingsFor(make(amount)).find((item) => item.ruleId === 'IRP-2194');
    assert.equal(finding.severity, 'rounding note');
  }
  for (const amount of [106.01, 103.99]) {
    const finding = findingsFor(make(amount)).find((item) => item.ruleId === 'IRP-2194');
    assert.equal(finding.severity, 'error');
  }
});

test('line amount, header sums and GST components are checked', () => {
  const invoice = cleanInvoice();
  invoice.ItemList[0].TotItemVal = 101;
  invoice.ItemList[0].IgstAmt = 3;
  invoice.ValDtls.IgstVal = 2;
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IRP-2194'));
  assert.ok(has(findings, 'IRP-2185'));
  assert.ok(has(findings, 'IRP-2235'));
});

test('zero taxable value does not require non-zero GST heads', () => {
  const invoice = cleanInvoice();
  invoice.ItemList[0].Discount = 100;
  invoice.ItemList[0].AssAmt = 0;
  invoice.ItemList[0].IgstAmt = 0;
  invoice.ItemList[0].TotItemVal = 0;
  invoice.ValDtls.AssVal = 0;
  invoice.ValDtls.IgstVal = 0;
  invoice.ValDtls.TotInvVal = 0;
  assert.ok(!findingsFor(invoice).some((finding) => ['IRP-2234', 'IRP-2235'].includes(finding.ruleId)));
});

test('export without payment permits zero IGST and a no-tax line value', () => {
  const invoice = cleanInvoice();
  invoice.TranDtls.SupTyp = 'EXPWOP';
  invoice.SellerDtls.Stcd = '27';
  invoice.BuyerDtls = { Gstin: 'URP', Stcd: '96', Pos: '96' };
  invoice.ItemList[0].IgstAmt = 0;
  invoice.ItemList[0].TotItemVal = 100;
  invoice.ValDtls.IgstVal = 0;
  invoice.ValDtls.TotInvVal = 100;
  assert.deepEqual(findingsFor(invoice), []);
});

test('IGST-on-intra is accepted for matching states when required flags are present', () => {
  const invoice = cleanInvoice();
  invoice.TranDtls.IgstOnIntra = 'Y';
  invoice.TranDtls.RegRev = 'Y';
  invoice.BuyerDtls = { Gstin: '27BBBBB0000B1ZT', Stcd: '27', Pos: '27' };
  invoice.ItemList[0].GstRt = 18;
  invoice.ItemList[0].IgstAmt = 18;
  invoice.ItemList[0].TotItemVal = 118;
  invoice.ValDtls = { AssVal: 100, CgstVal: 0, SgstVal: 0, IgstVal: 18, CesVal: 0,
    StCesVal: 0, Discount: 0, OthChrg: 0, RndOffAmt: 0, TotInvVal: 118 };
  assert.deepEqual(findingsFor(invoice), []);
});

test('40 percent is accepted in the published IRP GST-rate master', () => {
  const invoice = cleanInvoice();
  invoice.ItemList[0].GstRt = 40;
  invoice.ItemList[0].IgstAmt = 40;
  invoice.ItemList[0].TotItemVal = 140;
  invoice.ValDtls = { AssVal: 100, CgstVal: 0, SgstVal: 0, IgstVal: 40, CesVal: 0,
    StCesVal: 0, Discount: 0, OthChrg: 0, RndOffAmt: 0, TotInvVal: 140 };
  assert.ok(!findingsFor(invoice).some((finding) => finding.ruleId === 'IRP-2240'));
});

test('SEZ supply uses IGST even when supplier state and POS match', () => {
  const invoice = cleanInvoice();
  invoice.TranDtls.SupTyp = 'SEZWP';
  invoice.SellerDtls.Stcd = '27';
  invoice.BuyerDtls = { Gstin: '27BBBBB0000B1ZT', Stcd: '27', Pos: '27' };
  invoice.ItemList[0].GstRt = 18;
  invoice.ItemList[0].IgstAmt = 18;
  invoice.ItemList[0].TotItemVal = 118;
  invoice.ValDtls = { AssVal: 100, CgstVal: 0, SgstVal: 0, IgstVal: 18, CesVal: 0,
    StCesVal: 0, Discount: 0, OthChrg: 0, RndOffAmt: 0, TotInvVal: 118 };
  assert.deepEqual(findingsFor(invoice), []);
});

test('required quantities, units, and standard tax rates are checked', () => {
  const invoice = cleanInvoice();
  delete invoice.ItemList[0].Qty;
  delete invoice.ItemList[0].Unit;
  invoice.ItemList[0].GstRt = 4;
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IRP-2238'));
  assert.ok(has(findings, 'IRP-2239'));
  assert.ok(has(findings, 'IRP-2240'));
});

test('ad-valorem cess is checked, while the header still sums line cess', () => {
  const invoice = cleanInvoice();
  invoice.ItemList[0].CesRt = 10;
  invoice.ItemList[0].CesAmt = 8;
  invoice.ItemList[0].TotItemVal = 113;
  invoice.ValDtls.CesVal = 8;
  invoice.ValDtls.TotInvVal = 113;
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IRP-2266'));
});

test('credit and debit notes skip rate-based cess checks but still reconcile totals', () => {
  for (const documentType of ['CRN', 'DBN']) {
    const invoice = cleanInvoice();
    invoice.DocDtls.Typ = documentType;
    invoice.ItemList[0].CesRt = 10;
    invoice.ItemList[0].CesAmt = 8;
    invoice.ItemList[0].TotItemVal = 113;
    invoice.ValDtls.CesVal = 8;
    invoice.ValDtls.TotInvVal = 113;
    const findingIds = findingsFor(invoice).map((entry) => entry.ruleId);
    assert.ok(!findingIds.includes('IRP-2266'));
    assert.ok(!findingIds.includes('IRP-2267'));
  }
});

test('GSTIN state-prefix mismatch is reported', () => {
  const invoice = cleanInvoice();
  invoice.SellerDtls.Gstin = '29AAAAA0000A1Z2';
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IRP-2258'));
});

test('empty and duplicate line serials are reported', () => {
  const invoice = cleanInvoice();
  invoice.ItemList.push({ ...invoice.ItemList[0] });
  const findings = findingsFor(invoice);
  assert.ok(has(findings, 'IRP-2233'));
  invoice.ItemList = [];
  assert.ok(has(findingsFor(invoice), 'IRP-2228'));
});

test('seeded fixture generation is stable for the same seed', () => {
  const { generateCases } = require('../fixtures/generate');
  assert.deepEqual(generateCases(10, 1), generateCases(10, 1));
});
