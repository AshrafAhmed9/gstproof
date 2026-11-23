'use strict';

const { IRP_URL } = require('./common');

module.exports = {
  id: 'IRP-2228/2233',
  description: 'An e-invoice has at least one line, and every line serial number is unique.',
  source: IRP_URL,
  check(invoice) {
    if (invoice.kind !== 'e-invoice') return [];
    const findings = [];
    if (!invoice.items.length) findings.push(makeFinding(this, 'IRP-2228', 'ItemList', 'at least one item', 0,
      'An e-invoice must contain at least one item.'));
    const seen = new Set();
    for (const item of invoice.items) {
      if (seen.has(item.lineNo)) findings.push(makeFinding(this, 'IRP-2233', `ItemList[${item.lineNo}].SlNo`, 'unique serial', item.lineNo,
        'Line serial numbers must be unique.'));
      seen.add(item.lineNo);
    }
    return findings;
  },
};

function makeFinding(rule, ruleId, field, expected, actual, message) {
  return { ruleId, field, expected, actual, difference: null, tolerance: 0, severity: 'error', message,
    rule: rule.description, source: rule.source, minimalInvoice: { [field]: actual } };
}
