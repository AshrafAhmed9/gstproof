'use strict';

const { IGST_URL, IRP_URL, finding } = require('./common');

module.exports = {
  id: 'IGST-7-8/IRP-2172-2174',
  description: 'Ordinary intra-state supplies use CGST and SGST; inter-state supplies, including supplies to SEZ, use IGST.',
  source: `${IGST_URL} (sections 7 and 8); ${IRP_URL} (rules 2172, 2174)`,
  check(invoice) {
    const findings = [];
    if (invoice.expectedPlaceOfSupply && invoice.expectedPlaceOfSupply !== invoice.placeOfSupply) {
      findings.push({
        ruleId: this.id,
        field: 'BuyerDtls.Pos',
        expected: invoice.expectedPlaceOfSupply,
        actual: invoice.placeOfSupply,
        difference: null,
        tolerance: 0,
        severity: 'error',
        message: 'The exported place of supply differs from the independently supplied transaction context.',
        rule: this.description,
        source: this.source,
        minimalInvoice: { supplierState: invoice.supplierState, expectedPlaceOfSupply: invoice.expectedPlaceOfSupply,
          exportedPlaceOfSupply: invoice.placeOfSupply },
      });
    }

    if (!invoice.supplierState || !invoice.placeOfSupply) return findings;
    const intra = invoice.supplierState === invoice.placeOfSupply;
    const treatedAsInterState = !intra || invoice.supplyType.startsWith('SEZ') || invoice.supplyType.startsWith('EXP');
    const zeroRatedNoPayment = ['EXPWOP', 'SEZWOP'].includes(invoice.supplyType);
    if (!treatedAsInterState && !invoice.igstOnIntra) {
      for (const item of invoice.items) {
        if (item.igst !== 0 || (item.taxable > 0 && item.cgst === 0 && item.sgst === 0 && item.taxRate > 0)) {
          findings.push(taxFinding(this, invoice, item, 'IGST', 0, item.igst, 'Intra-state tax heads should use CGST and SGST.'));
          break;
        }
      }
    } else if (treatedAsInterState || invoice.igstOnIntra) {
      for (const item of invoice.items) {
        if (item.cgst !== 0 || item.sgst !== 0 || (!zeroRatedNoPayment && item.taxable > 0 && item.igst === 0 && item.taxRate > 0)) {
          findings.push(taxFinding(this, invoice, item, 'CGST/SGST', 0, item.cgst + item.sgst,
            'Inter-state tax heads should use IGST.'));
          break;
        }
      }
    }
    return findings;
  },
};

function taxFinding(rule, invoice, item, field, expected, actual, message) {
  return {
    ruleId: rule.id,
    field: `items[${item.lineNo}].${field}`,
    expected,
    actual,
    difference: null,
    tolerance: 0,
    severity: 'error',
    message,
    rule: rule.description,
    source: rule.source,
    minimalInvoice: { supplierState: invoice.supplierState, placeOfSupply: invoice.placeOfSupply,
      items: [{ lineNo: item.lineNo, cgst: item.cgst, sgst: item.sgst, igst: item.igst }] },
  };
}
