'use strict';

const { IRP_URL, IRP_VALUES_URL, money } = require('./common');

module.exports = {
  id: 'IRP-2189-DISCOUNT-DOUBLE-COUNT',
  description: 'A line discount repeated as an invoice-level discount can make the e-invoice total subtract the same discount twice.',
  source: `${IRP_URL} (rule 2189); ${IRP_VALUES_URL}`,
  check(invoice) {
    if (invoice.kind !== 'e-invoice' || invoice.items.length === 0) return [];
    const lineDiscounts = money(invoice.items.reduce((sum, item) => sum + item.discount, 0));
    const invoiceDiscount = invoice.totals.discount;
    const expectedTotal = money(invoice.items.reduce((sum, item) => sum + item.total, 0)
      + invoice.totals.otherCharges - invoiceDiscount + invoice.totals.roundOff);
    const discrepancy = money(invoice.totals.total - expectedTotal);
    if (invoiceDiscount <= 0 || lineDiscounts <= 0 || Math.abs(invoiceDiscount - lineDiscounts) > 0.01
      || Math.abs(Math.abs(discrepancy) - invoiceDiscount) > 0.01 || Math.abs(discrepancy) <= 1) return [];
    return [{
      ruleId: this.id,
      field: 'ValDtls.Discount',
      expected: 'discount recorded once',
      actual: 'matching line and invoice discounts with total not reflecting invoice subtraction',
      difference: discrepancy,
      tolerance: 1,
      severity: 'error',
      message: 'The invoice-level discount matches the sum of line discounts, but the total behaves as though the invoice-level discount was not applied; this is consistent with a repeated line discount.',
      rule: this.description,
      source: this.source,
      minimalInvoice: { ItemList: [{ Discount: lineDiscounts, TotItemVal: invoice.items[0].total }],
        ValDtls: { Discount: invoiceDiscount, TotInvVal: invoice.totals.total } },
    }];
  },
};
