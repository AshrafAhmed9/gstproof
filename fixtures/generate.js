'use strict';

const TAX_RATES = [0, 5, 12, 18, 28];
const STATES = ['27', '29', '07', '09'];

function createRng(seed) {
  let state = Number(seed) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
}

function generatedInvoice(index, random) {
  const supplierState = STATES[Math.floor(random() * STATES.length)];
  const buyerState = STATES[Math.floor(random() * STATES.length)];
  const expectedPlaceOfSupply = random() < 0.08 ? STATES[Math.floor(random() * STATES.length)] : buyerState;
  const items = Array.from({ length: 1 + Math.floor(random() * 3) }, (_, itemIndex) => {
    const rupees = 50 + Math.floor(random() * 1951);
    const quantity = 1 + Math.floor(random() * 4);
    const gross = rupees * quantity;
    return {
      lineNo: String(itemIndex + 1),
      description: `Synthetic item ${itemIndex + 1}`,
      quantity,
      rate: rupees,
      gross,
      gstRate: TAX_RATES[Math.floor(random() * TAX_RATES.length)],
      discount: random() < 0.3 ? Math.floor(random() * Math.min(101, gross + 1)) : 0,
      cess: 0,
    };
  });
  const discount = items.reduce((total, item) => total + item.discount, 0);
  return {
    caseId: `seed-${index + 1}`,
    supplierState,
    buyerState,
    placeOfSupply: buyerState,
    expectedPlaceOfSupply,
    discount: { amount: discount, treatment: 'pre-supply' },
    invoiceDiscount: discount,
    items,
    documentType: 'INV',
  };
}

function generateCases(count, seed) {
  const random = createRng(seed);
  return Array.from({ length: count }, (_, index) => generatedInvoice(index, random));
}

module.exports = { generateCases, createRng };
