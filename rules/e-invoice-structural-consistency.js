'use strict';

const { IRP_URL } = require('./common');
const STANDARD_RATES = new Set([0, 0.5, 1, 2, 3, 5, 12, 18, 28, 40]);
const EXPORTS = new Set(['EXPWP', 'EXPWOP']);
const DOMESTIC = new Set(['B2B', 'SEZWP', 'SEZWOP', 'DEXP']);

module.exports = {
  id: 'IRP-2163/2211-2213/2232/2238-2242/2261-2262/2268/2294',
  description: 'Offline structural and supply-type checks for document date, GSTIN pairing, line quantity/UQC, notified rates, export POS codes, and IGST-on-intra flags.',
  source: IRP_URL,
  check(invoice) {
    if (invoice.kind !== 'e-invoice') return [];
    const findings = [];
    const push = (ruleId, field, expected, actual, message) => findings.push({
      ruleId, field, expected, actual, difference: null, tolerance: 0, severity: 'error',
      message, rule: this.description, source: this.source, minimalInvoice: { [field]: actual },
    });
    if (invoice.supplierGstin && invoice.buyerGstin && invoice.supplierGstin === invoice.buyerGstin) {
      push('IRP-2211', 'SellerDtls.Gstin / BuyerDtls.Gstin', 'different GSTINs', invoice.supplierGstin,
        'Supplier and recipient GSTINs must differ.');
    }
    if (invoice.supplyType === 'B2B' && invoice.buyerGstin === 'URP') {
      push('IRP-2212', 'BuyerDtls.Gstin', 'registered recipient GSTIN', 'URP', 'A B2B recipient cannot use URP.');
    }
    if (invoice.supplierGstin === 'URP') {
      push('IRP-2213', 'SellerDtls.Gstin', 'supplier GSTIN', 'URP', 'The supplier GSTIN cannot be URP.');
    }
    if (EXPORTS.has(invoice.supplyType)) {
      if (invoice.placeOfSupply !== '96') push('IRP-2232', 'BuyerDtls.Pos', '96', invoice.placeOfSupply,
        'Export transactions use POS code 96.');
      if (invoice.buyerState !== '96') push('IRP-2261', 'BuyerDtls.Stcd', '96', invoice.buyerState,
        'Export recipient state code should be 96.');
      if (invoice.buyerGstin !== 'URP') push('IRP-2248', 'BuyerDtls.Gstin', 'URP', invoice.buyerGstin,
        'An export transaction uses URP for the recipient GSTIN.');
    } else if (DOMESTIC.has(invoice.supplyType)) {
      if (invoice.placeOfSupply === '96') push('IRP-2242', 'BuyerDtls.Pos', 'domestic state code', '96',
        'POS code 96 is reserved for export transactions.');
      if (invoice.buyerState === '96') push('IRP-2261', 'BuyerDtls.Stcd', 'domestic state code', '96',
        'Recipient state code 96 is reserved for export transactions.');
    }
    if (invoice.igstOnIntra && invoice.supplierState !== invoice.placeOfSupply) {
      push('IRP-2262', 'TranDtls.IgstOnIntra', 'Y only when supplier state equals POS', 'Y',
        'The IGST-on-intra flag requires supplier state and POS to match.');
    }
    if (invoice.igstOnIntra && ['EXPWP', 'EXPWOP', 'SEZWP', 'SEZWOP'].includes(invoice.supplyType)) {
      push('IRP-2268', 'TranDtls.IgstOnIntra', 'N for export and SEZ transactions', 'Y',
        'The IGST-on-intra flag is not used for export or SEZ transactions.');
    }
    if (invoice.igstOnIntra && !invoice.reverseCharge) {
      push('IRP-2294', 'TranDtls.RegRev', 'Y when IGST-on-intra applies', 'N',
        'IRP requires reverse-charge to be marked when IGST-on-intra applies.');
    }
    for (const item of invoice.items) {
      if (item.quantity == null || item.quantity <= 0) push('IRP-2238', `ItemList[${item.lineNo}].Qty`, 'positive quantity', item.quantity,
        'A positive quantity is required for each line.');
      if (!item.unit) push('IRP-2239', `ItemList[${item.lineNo}].Unit`, 'UQC value', '',
        'A unit quantity code is required for each line.');
      if (!STANDARD_RATES.has(item.taxRate)) push('IRP-2240', `ItemList[${item.lineNo}].GstRt`, [...STANDARD_RATES], item.taxRate,
        'The GST rate is not in the offline standard-rate list published on the IRP page.');
    }
    if (invoice.documentDate && isFutureDate(invoice.documentDate)) {
      push('IRP-2163', 'DocDtls.Dt', 'not a future date', invoice.documentDate,
        'The document date must not be later than the local run date.');
    }
    return findings;
  },
};

function isFutureDate(value) {
  const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const date = match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])) : new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const today = new Date();
  date.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return date > today;
}
