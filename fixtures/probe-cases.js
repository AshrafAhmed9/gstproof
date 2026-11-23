'use strict';

const rsamDiscount = {
  caseId: 'rsam-pre-supply-discount',
  supplierState: '27', buyerState: '27', placeOfSupply: '27', expectedPlaceOfSupply: '27',
  invoiceDiscount: 100, discount: { amount: 100, treatment: 'pre-supply' }, documentType: 'INV',
  items: [{ lineNo: '1', description: 'Synthetic goods', quantity: 1, rate: 1000, gstRate: 18, discount: 0 }],
};

const twinnDiscount = {
  caseId: 'twinntechies-line-discount-2189',
  supplierState: '27', buyerState: '27', placeOfSupply: '27', expectedPlaceOfSupply: '27',
  invoiceDiscount: 100, discount: { amount: 100, treatment: 'pre-supply' }, documentType: 'INV',
  items: [{ lineNo: '1', description: 'Synthetic goods', quantity: 1, rate: 1000, gstRate: 18, discount: 100 }],
};

const twinnPlaceOfSupply = {
  caseId: 'twinntechies-place-of-supply-override',
  supplierState: '27', buyerState: '27', placeOfSupply: '27', expectedPlaceOfSupply: '29',
  invoiceDiscount: 0, discount: { amount: 0, treatment: 'pre-supply' }, documentType: 'INV',
  items: [{ lineNo: '1', description: 'Synthetic goods', quantity: 10, rate: 1000, gstRate: 18, discount: 0 }],
};

const freeGstClean = {
  caseId: 'free-gst-clean-einvoice',
  supplierState: '27', buyerState: '07', placeOfSupply: '07', expectedPlaceOfSupply: '07',
  invoiceDiscount: 0, taxInclusive: true, discount: { amount: 0, treatment: 'pre-supply' }, documentType: 'INV',
  items: [{ lineNo: '1', description: 'Synthetic goods', quantity: 1, rate: 105, gstRate: 5, discount: 0 }],
};

module.exports = { rsamDiscount, twinnDiscount, twinnPlaceOfSupply, freeGstClean };
