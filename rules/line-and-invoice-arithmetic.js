'use strict';

const { IRP_URL, money, finding, sum } = require('./common');

module.exports = {
  id: 'IRP-2182-2187/2194',
  description: 'Line components and invoice component totals reconcile to their reported amounts.',
  source: `${IRP_URL} (rules 2182–2187, 2194)`,
  check(invoice) {
    const findings = [];
    for (const item of invoice.items) {
      const withTax = money(item.taxable + item.cgst + item.sgst + item.igst + item.cess + item.stateCess + item.otherCharges);
      const withoutTax = money(item.taxable + item.otherCharges);
      const noTaxExpected = ['EXPWOP', 'SEZWOP'].includes(invoice.supplyType);
      const acceptsEither = invoice.reverseCharge || invoice.supplyType === 'EXPWP';
      const expected = noTaxExpected ? withoutTax : acceptsEither && Math.abs(item.total - withoutTax) < Math.abs(item.total - withTax)
        ? withoutTax : withTax;
      const result = finding({ ...this, id: 'IRP-2194' }, `items[${item.lineNo}].total`, expected, item.total,
        'Line total should equal taxable value, tax, cess and line other charges.', {
          tolerance: 1, invoice, minimalInvoice: { items: [{ lineNo: item.lineNo, taxable: item.taxable,
            cgst: item.cgst, sgst: item.sgst, igst: item.igst, cess: item.cess,
            stateCess: item.stateCess, otherCharges: item.otherCharges, total: item.total }] },
        });
      if (result) findings.push(result);
    }

    for (const [key, field, ruleId] of [
      ['taxable', 'totals.taxable', 'IRP-2182'],
      ['sgst', 'totals.sgst', 'IRP-2183'],
      ['cgst', 'totals.cgst', 'IRP-2184'],
      ['igst', 'totals.igst', 'IRP-2185'],
      ['cess', 'totals.cess', 'IRP-2186'],
      ['stateCess', 'totals.stateCess', 'IRP-2187'],
    ]) {
      const expected = sum(invoice.items, key === 'taxable' ? 'taxable' : key);
      // Compare the same displayed currency units: unrounded 21.525 versus
      // rounded 21.53 is not a reconciliation difference when both display
      // as 21.53. Preserve the raw normalized sums for other calculations.
      const actual = money(invoice.totals[key]);
      const result = finding({ ...this, id: ruleId }, field, expected, actual,
        `Invoice ${key} total should equal the sum of the matching line values.`, { invoice });
      if (result) findings.push(result);
    }
    return findings;
  },
};
