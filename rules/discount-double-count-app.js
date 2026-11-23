'use strict';

const { CGST_URL, IRP_URL } = require('./common');

module.exports = {
  id: 'DISCOUNT-DOUBLE-COUNT',
  description: 'The same invoice discount must not be applied once to the tax base and again to the final invoice amount.',
  source: `${IRP_URL} (rule 2189); ${CGST_URL} (CGST Act, section 15(3))`,
  check(invoice) {
    if (invoice.kind !== 'invoice' || invoice.discount.treatment !== 'pre-supply' || invoice.discount.amount <= 0) return [];
    const gross = invoice.items.reduce((sum, item) => sum + item.gross, 0);
    const tax = invoice.totals.cgst + invoice.totals.sgst + invoice.totals.igst + invoice.totals.cess + invoice.totals.stateCess;
    const totalWithTaxBase = gross + tax - invoice.discount.amount;
    const taxableAfterDiscount = gross - invoice.discount.amount;
    const impliedTaxableValue = invoice.totals.taxable;
    const expectedTaxBase = taxableAfterDiscount;
    const delta = Math.round((impliedTaxableValue - expectedTaxBase + Number.EPSILON) * 100) / 100;
    if (Math.abs(delta) <= 0.01) return [];
    return [{
      ruleId: this.id,
      field: 'totals.taxable',
      expected: expectedTaxBase,
      actual: impliedTaxableValue,
      difference: delta,
      tolerance: 0,
      severity: 'error',
      message: 'The recorded pre-supply discount was removed from the payable total but was not removed from the taxable base.',
      rule: this.description,
      source: this.source,
      minimalInvoice: { gross, discount: invoice.discount.amount, expectedTaxable: expectedTaxBase,
        actualTaxable: impliedTaxableValue, totalWithTaxBase },
    }];
  },
};
