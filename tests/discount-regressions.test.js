'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { checkInvoice } = require('../src/engine');

const byRule = (findings, ruleId) => findings.filter((finding) => finding.ruleId === ruleId);

test('a valid line discount with no header discount is not treated as an invoice discount error', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27', expectedPlaceOfSupply: '27',
    documentType: 'INV', discount: { amount: 0, treatment: 'pre-supply' },
    items: [{ lineNo: '1', gross: 1139, discount: 47, taxable: 1092,
      taxRate: 0, cgst: 0, sgst: 0, igst: 0, total: 1092 }],
    totals: { taxable: 1092, cgst: 0, sgst: 0, igst: 0, total: 1092, roundOff: 0 },
  };

  assert.deepEqual(checkInvoice(invoice).findings, []);
});

test('the Rsam invoice-level discount remains a material taxable and tax calculation finding', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27', expectedPlaceOfSupply: '27',
    documentType: 'INV', discount: { amount: 100, treatment: 'pre-supply' },
    items: [{ lineNo: '1', gross: 1000, discount: 0, taxable: 1000,
      taxRate: 18, cgst: 90, sgst: 90, igst: 0, total: 1180 }],
    totals: { taxable: 1000, cgst: 90, sgst: 90, igst: 0, total: 1080, roundOff: 0 },
  };
  const findings = checkInvoice(invoice).findings;
  const taxable = byRule(findings, 'CGST-15(3)(a)').find((finding) => finding.field === 'totals.taxable');
  const total = byRule(findings, 'GST-CALCULATION-AFTER-DISCOUNT').find((finding) => finding.field === 'totals.total');

  assert.equal(taxable.expected, 900);
  assert.equal(taxable.actual, 1000);
  assert.equal(total.expected, 1062);
  assert.equal(total.actual, 1080);
  assert.equal(total.difference, 18);
});

test('line and header discounts are both deducted once from aggregate taxable value', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27',
    documentType: 'INV', discount: { amount: 30, treatment: 'pre-supply' },
    items: [{ lineNo: '1', gross: 1000, discount: 20, taxable: 950,
      taxRate: 18, cgst: 85.5, sgst: 85.5, igst: 0, total: 1121 }],
    totals: { taxable: 950, cgst: 85.5, sgst: 85.5, igst: 0, total: 1121, roundOff: 0 },
  };

  assert.deepEqual(checkInvoice(invoice).findings, []);
});

test('mixed-rate header discount does not assume a proportional line allocation', () => {
  const invoice = {
    supplierState: '27', buyerState: '27', placeOfSupply: '27',
    documentType: 'INV', discount: { amount: 100, treatment: 'pre-supply' },
    items: [
      { lineNo: '1', gross: 1000, discount: 0, taxable: 900,
        taxRate: 5, cgst: 22.5, sgst: 22.5, igst: 0, total: 945 },
      { lineNo: '2', gross: 1000, discount: 0, taxable: 1000,
        taxRate: 18, cgst: 90, sgst: 90, igst: 0, total: 1180 },
    ],
    totals: { taxable: 1900, cgst: 112.5, sgst: 112.5, igst: 0, total: 2125, roundOff: 0 },
  };
  const findings = checkInvoice(invoice).findings;

  assert.deepEqual(findings, []);
});

test('one-paisa CGST/SGST split is a rounding note only within both 2234 tolerances', () => {
  const invoice = {
    supplierState: '07', buyerState: '07', placeOfSupply: '07',
    documentType: 'INV', discount: { amount: 0, treatment: 'pre-supply' },
    items: [{ lineNo: '1', gross: 4089, discount: 0, taxable: 4089,
      taxRate: 5, cgst: 102.22, sgst: 102.23, igst: 0, total: 4293.45 }],
    totals: { taxable: 4089, cgst: 102.22, sgst: 102.23, igst: 0, total: 4293.45, roundOff: 0 },
  };
  const findings = checkInvoice(invoice).findings;
  const equality = byRule(findings, 'IRP-2227')[0];

  assert.equal(equality.severity, 'rounding note');
  assert.equal(equality.difference, 0.01);
  assert.ok(byRule(findings, 'IRP-2234').every((finding) => finding.severity === 'rounding note'));
});

test('a two-paisa CGST/SGST split remains an IRP-2227 error', () => {
  const invoice = {
    supplierState: '07', buyerState: '07', placeOfSupply: '07',
    documentType: 'INV', discount: { amount: 0, treatment: 'pre-supply' },
    items: [{ lineNo: '1', gross: 4089, discount: 0, taxable: 4089,
      taxRate: 5, cgst: 102.22, sgst: 102.24, igst: 0, total: 4293.46 }],
    totals: { taxable: 4089, cgst: 102.22, sgst: 102.24, igst: 0, total: 4293.46, roundOff: 0 },
  };
  const equality = byRule(checkInvoice(invoice).findings, 'IRP-2227')[0];

  assert.equal(equality.severity, 'error');
  assert.equal(equality.difference, 0.02);
});
