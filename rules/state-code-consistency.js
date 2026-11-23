'use strict';

const { IRP_URL, IRP_VALUES_URL } = require('./common');

const DOMESTIC_STATE_CODES = new Set([
  ...Array.from({ length: 38 }, (_, index) => String(index + 1).padStart(2, '0')),
  '96', '97', '99',
]);

module.exports = {
  id: 'IRP-2243/2258/2259/2260/2265',
  description: 'Supplier and recipient GSTIN state prefixes match their declared state codes, and domestic place-of-supply/state codes use a recognized IRP code.',
  source: `${IRP_URL} (rules 2243, 2258–2260, 2265); ${IRP_VALUES_URL}`,
  check(invoice) {
    if (invoice.kind !== 'e-invoice') return [];
    const findings = [];
    const entries = [
      ['SellerDtls.Stcd', invoice.supplierState, invoice.supplierGstin, 'IRP-2258', 'supplier'],
      ['BuyerDtls.Stcd', invoice.buyerState, invoice.buyerGstin, 'IRP-2265', 'recipient'],
    ];
    for (const [field, state, gstin, ruleId, label] of entries) {
      if (state && !DOMESTIC_STATE_CODES.has(state)) findings.push(makeFinding(this, `IRP-${label === 'supplier' ? '2259' : '2260'}`,
        field, 'recognized IRP state code', state, `The ${label} state code is not in the offline IRP state-code set.`));
      if (gstin && gstin !== 'URP' && state && gstin.slice(0, 2) !== state) {
        findings.push(makeFinding(this, ruleId, `${field} / GSTIN`, state, gstin.slice(0, 2),
          `The ${label} GSTIN state prefix does not match the declared state code.`));
      }
    }
    if (invoice.placeOfSupply && !DOMESTIC_STATE_CODES.has(invoice.placeOfSupply)) {
      findings.push(makeFinding(this, 'IRP-2243', 'BuyerDtls.Pos', 'recognized IRP state code', invoice.placeOfSupply,
        'The place-of-supply code is not in the offline IRP state-code set.'));
    }
    return findings;
  },
};

function makeFinding(rule, ruleId, field, expected, actual, message) {
  return { ruleId, field, expected, actual, difference: null, tolerance: 0, severity: 'error', message,
    rule: rule.description, source: rule.source, minimalInvoice: { [field]: actual } };
}
