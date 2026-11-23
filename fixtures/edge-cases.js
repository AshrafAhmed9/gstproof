'use strict';

function cleanInvoice() {
  return {
    kind: 'e-invoice',
    SellerDtls: { Gstin: '27AAAAA0000A1Z2', Stcd: '27' },
    BuyerDtls: { Gstin: '07BBBBB0000B1Z3', Stcd: '07', Pos: '07' },
    TranDtls: { SupTyp: 'B2B', IgstOnIntra: 'N' },
    DocDtls: { Typ: 'INV' },
    ItemList: [{ SlNo: '1', Qty: 1, Unit: 'NOS', TotAmt: 100, Discount: 0, AssAmt: 100, GstRt: 5,
      IgstAmt: 5, CgstAmt: 0, SgstAmt: 0, CesAmt: 0, StateCesAmt: 0, OthChrg: 0, TotItemVal: 105 }],
    ValDtls: { AssVal: 100, CgstVal: 0, SgstVal: 0, IgstVal: 5, CesVal: 0,
      StCesVal: 0, Discount: 0, OthChrg: 0, RndOffAmt: 0, TotInvVal: 105 },
  };
}

function doubleDiscountInvoice({ total = 1062, discount = 100 } = {}) {
  return {
    kind: 'e-invoice',
    SellerDtls: { Gstin: '27AAAAA0000A1Z2', Stcd: '27' },
    BuyerDtls: { Gstin: '27BBBBB0000B1Z3', Stcd: '27', Pos: '27' },
    TranDtls: { SupTyp: 'B2B', IgstOnIntra: 'N' },
    DocDtls: { Typ: 'INV' },
    ItemList: [{ SlNo: '1', Qty: 1, Unit: 'NOS', TotAmt: 1000, Discount: 100, AssAmt: 900, GstRt: 18,
      IgstAmt: 0, CgstAmt: 81, SgstAmt: 81, CesAmt: 0, StateCesAmt: 0,
      OthChrg: 0, TotItemVal: 1062 }],
    ValDtls: { AssVal: 900, CgstVal: 81, SgstVal: 81, IgstVal: 0, CesVal: 0,
      StCesVal: 0, Discount: discount, OthChrg: 0, RndOffAmt: 0, TotInvVal: total },
  };
}

function withinToleranceInvoice(difference) {
  const invoice = cleanInvoice();
  invoice.ValDtls.TotInvVal += difference;
  return invoice;
}

module.exports = { cleanInvoice, doubleDiscountInvoice, withinToleranceInvoice };
