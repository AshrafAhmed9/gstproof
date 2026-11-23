'use strict';

const { CGST_URL, IGST_URL, money } = require('./common');

module.exports = {
  id: 'GST-CALCULATION-AFTER-DISCOUNT',
  description: 'A qualifying invoice discount reduces the taxable base before the applicable GST heads and payable total are calculated.',
  source: `${CGST_URL} (section 15); ${IGST_URL} (sections 7 and 8)`,
  check(invoice) {
    if (invoice.kind === 'e-invoice' || invoice.discount.treatment !== 'pre-supply'
      || invoice.discount.amount <= 0 || invoice.items.length === 0) return [];

    const rates = new Set(invoice.items.map((item) => item.taxRate));
    // With mixed rates, total taxable value is checkable but tax cannot be
    // independently recomputed without a target-specific invoice-discount
    // allocation. Do not invent a proportional allocation.
    if (rates.size !== 1) return [];

    const taxable = money(invoice.items.reduce((total, item) => total + item.gross - item.discount, 0)
      - invoice.discount.amount);
    if (taxable < 0) return [];
    const rate = invoice.items[0].taxRate;
    const tax = money(taxable * rate / 100);
    const intra = invoice.supplierState === invoice.placeOfSupply;
    const expected = {
      taxable,
      cgst: intra ? money(tax / 2) : 0,
      sgst: intra ? money(tax / 2) : 0,
      igst: intra ? 0 : tax,
    };
    const expectedTotal = money(expected.taxable + expected.cgst + expected.sgst + expected.igst
      + invoice.totals.cess + invoice.totals.stateCess + invoice.totals.roundOff);
    return [
      ['totals.cgst', expected.cgst, invoice.totals.cgst],
      ['totals.sgst', expected.sgst, invoice.totals.sgst],
      ['totals.igst', expected.igst, invoice.totals.igst],
      ['totals.total', expectedTotal, invoice.totals.total],
    ].map(([field, value, actual]) => ({
      field, expected: money(value), actual: money(actual),
      difference: money(money(actual) - money(value)),
    })).filter(({ difference }) => difference !== 0)
      .map(({ field, expected, actual, difference }) => ({
        ruleId: this.id, field, expected, actual, difference,
        tolerance: 0.01, severity: Math.abs(difference) <= 0.01 ? 'rounding note' : 'error',
        message: 'The exported tax or payable amount does not match a calculation using the taxable base after the recorded pre-supply discount.',
        rule: this.description, source: this.source,
        minimalInvoice: { supplierState: invoice.supplierState, placeOfSupply: invoice.placeOfSupply,
          discount: { amount: invoice.discount.amount, treatment: 'pre-supply' },
          items: invoice.items.map((item) => ({ gross: item.gross, discount: item.discount,
            taxRate: item.taxRate, taxable: item.taxable, cgst: item.cgst, sgst: item.sgst, igst: item.igst })),
          totals: { ...invoice.totals } },
      }));
  },
};
