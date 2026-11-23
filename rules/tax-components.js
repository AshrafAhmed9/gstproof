'use strict';

const { IRP_URL, IRP_VALUES_URL, money, finding } = require('./common');

module.exports = {
  id: 'IRP-2227/2234/2235',
  description: 'Intra-state CGST and SGST are equal; each applicable GST component matches the taxable value and GST rate within the published ₹1 tolerance.',
  source: `${IRP_URL} (rules 2227, 2234, 2235); ${IRP_VALUES_URL}`,
  check(invoice) {
    if (invoice.documentType === 'CRN' || invoice.documentType === 'DBN') return [];
    const findings = [];
    const intra = invoice.supplierState && invoice.supplierState === invoice.placeOfSupply
      && !['SEZWP', 'SEZWOP', 'EXPWP', 'EXPWOP'].includes(invoice.supplyType);
    const zeroRatedNoPayment = ['EXPWOP', 'SEZWOP'].includes(invoice.supplyType);
    for (const item of invoice.items) {
      if (intra && !invoice.igstOnIntra) {
        const expectedHalfTax = money(item.taxable * item.taxRate / 200);
        const bothWithin2234Tolerance = Math.abs(money(item.cgst - expectedHalfTax)) <= 1
          && Math.abs(money(item.sgst - expectedHalfTax)) <= 1;
        const onePaisaSplit = Math.abs(money(item.sgst - item.cgst)) <= 0.01;
        const equal = finding({ ...this, id: 'IRP-2227' }, `items[${item.lineNo}].SgstAmt`, item.cgst, item.sgst,
          onePaisaSplit && bothWithin2234Tolerance
            ? 'CGST and SGST differ by one paisa; each remains within the published rule 2234 tolerance.'
            : 'For ordinary intra-state supply, SGST and CGST should be equal.', {
            invoice,
            tolerance: onePaisaSplit && bothWithin2234Tolerance ? 0.01 : 0,
          });
        if (equal) findings.push(equal);
        for (const [field, actual] of [['CgstAmt', item.cgst], ['SgstAmt', item.sgst]]) {
          const result = item.taxable > 0 ? finding({ ...this, id: 'IRP-2234' }, `items[${item.lineNo}].${field}`, expectedHalfTax, actual,
            `${field} should equal taxable value × GST rate ÷ 2.`, { tolerance: 1, invoice }) : null;
          if (result) findings.push(result);
        }
      } else {
        const expectedIgst = money(item.taxable * item.taxRate / 100);
        const result = item.taxable > 0 && !(zeroRatedNoPayment && item.igst === 0)
          ? finding({ ...this, id: 'IRP-2235' }, `items[${item.lineNo}].IgstAmt`, expectedIgst, item.igst,
            'IGST should equal taxable value × GST rate.', { tolerance: 1, invoice }) : null;
        if (result) findings.push(result);
      }
    }
    return findings;
  },
};
