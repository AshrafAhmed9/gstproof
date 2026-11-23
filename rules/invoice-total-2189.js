'use strict';

const { IRP_URL, IRP_VALUES_URL, money, finding, sum } = require('./common');

module.exports = {
  id: 'IRP-2189',
  description: 'Invoice total equals item totals plus other charges, minus invoice-level discount, plus round-off, within ₹1.',
  source: `${IRP_URL} (rule 2189); ${IRP_VALUES_URL}`,
  check(invoice) {
    if (invoice.kind !== 'e-invoice') return [];
    const expected = money(sum(invoice.items, 'total') + invoice.totals.otherCharges - invoice.totals.discount + invoice.totals.roundOff);
    const result = finding(this, 'ValDtls.TotInvVal', expected, invoice.totals.total,
      'Invoice total should add item totals, other charges and round-off, then subtract the invoice-level discount.', {
        tolerance: 1,
        invoice,
        minimalInvoice: { ItemList: [{ TotItemVal: sum(invoice.items, 'total') }], ValDtls: {
          OthChrg: invoice.totals.otherCharges, Discount: invoice.totals.discount,
          RndOffAmt: invoice.totals.roundOff, TotInvVal: invoice.totals.total,
        } },
      });
    return result ? [result] : [];
  },
};
