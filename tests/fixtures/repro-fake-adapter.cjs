'use strict';

module.exports = {
  name: 'Fake Discount App',
  pin: 'test-pin',
  run() {
    const fixed = process.env.GSTPROOF_FAKE_FIXED === '1';
    const taxable = fixed ? 900 : 1000;
    const cgst = fixed ? 81 : 90;
    const sgst = fixed ? 81 : 90;
    const total = fixed ? 1062 : 1080;
    return {
      supplierState: '27', buyerState: '27', placeOfSupply: '27',
      documentType: 'INV', discount: { amount: 100, treatment: 'pre-supply' },
      items: [{ lineNo: '1', gross: 1000, discount: 0, taxable,
        taxRate: 18, cgst, sgst, igst: 0, total: taxable + cgst + sgst }],
      totals: { taxable, cgst, sgst, igst: 0, total, roundOff: 0 },
    };
  },
};
