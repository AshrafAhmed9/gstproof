'use strict';

const { IRP_URL, IRP_VALUES_URL, money, finding } = require('./common');

module.exports = {
  id: 'IRP-2266/2267',
  description: 'Ad-valorem cess fields match taxable value multiplied by the declared cess rate; non-ad-valorem amounts are only checked in the invoice aggregate.',
  source: `${IRP_URL} (rules 2186, 2187, 2266, 2267); ${IRP_VALUES_URL}`,
  check(invoice) {
    if (invoice.kind !== 'e-invoice') return [];
    // The IRP's detailed values article excludes credit/debit notes from
    // rate-based component validation; totals remain checked by other rules.
    if (invoice.documentType === 'CRN' || invoice.documentType === 'DBN') return [];
    const findings = [];
    for (const item of invoice.items) {
      if (item.cessRate > 0) {
        const expected = money(item.taxable * item.cessRate / 100);
        const result = finding({ ...this, id: 'IRP-2266' }, `ItemList[${item.lineNo}].CesAmt`, expected,
          item.cessAdValorem, 'Ad-valorem cess should equal taxable value × cess rate.', { tolerance: 1, invoice });
        if (result) findings.push(result);
      }
      if (item.stateCessRate > 0) {
        const expected = money(item.taxable * item.stateCessRate / 100);
        const result = finding({ ...this, id: 'IRP-2267' }, `ItemList[${item.lineNo}].StateCesAmt`, expected,
          item.stateCessAdValorem, 'Ad-valorem state cess should equal taxable value × state cess rate.', { tolerance: 1, invoice });
        if (result) findings.push(result);
      }
    }
    return findings;
  },
};
