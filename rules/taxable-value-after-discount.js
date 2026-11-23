'use strict';

const { CGST_URL, IRP_URL, money, finding } = require('./common');

module.exports = {
  id: 'CGST-15(3)(a)',
  description: 'A discount given at or before supply and recorded on the invoice is deducted from the taxable value.',
  source: `${CGST_URL} (section 15); ${IRP_URL} (rule 2193)`,
  check(invoice) {
    const findings = [];
    const hasInvoiceDiscount = invoice.kind !== 'e-invoice'
      && invoice.discount.treatment === 'pre-supply'
      && invoice.discount.recordedOnInvoice
      && invoice.discount.amount > 0;
    for (const item of invoice.items) {
      // A header discount cannot be assigned to individual lines without target
      // context. Check line discounts directly only when no header discount exists.
      if (invoice.kind !== 'e-invoice' && hasInvoiceDiscount) continue;
      const expected = money(item.gross - item.discount);
      const result = finding(this, `items[${item.lineNo}].taxable`, expected, item.taxable,
        `Taxable value should be gross amount minus the recorded pre-supply line discount.`, {
          invoice, minimalInvoice: { items: [{ lineNo: item.lineNo, gross: item.gross, discount: item.discount, taxable: item.taxable }] },
        });
      if (result) findings.push(result);
    }

    if (hasInvoiceDiscount) {
      const expected = money(sumGross(invoice.items) - sumLineDiscounts(invoice.items) - invoice.discount.amount);
      const actual = invoice.totals.taxable;
      const result = finding(this, 'totals.taxable', expected, actual,
        'The recorded pre-supply invoice discount should reduce the invoice taxable base.', {
          invoice, minimalInvoice: { supplierState: invoice.supplierState, placeOfSupply: invoice.placeOfSupply,
            discount: { amount: invoice.discount.amount, treatment: 'pre-supply' },
            items: [{ gross: sumGross(invoice.items), lineDiscounts: sumLineDiscounts(invoice.items),
              invoiceDiscount: invoice.discount.amount, taxable: actual }],
            totals: { taxable: actual } },
        });
      if (result) findings.push(result);
    }
    return findings;
  },
};

function sumGross(items) {
  return money(items.reduce((total, item) => total + item.gross, 0));
}

function sumLineDiscounts(items) {
  return money(items.reduce((total, item) => total + item.discount, 0));
}
