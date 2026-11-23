'use strict';

const number = (value, fallback = 0) => {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const first = (...values) => values.find((value) => value !== undefined && value !== null);

function normalizeEInvoice(json, context = {}) {
  const lines = Array.isArray(json?.ItemList) ? json.ItemList : [];
  const values = json?.ValDtls || {};
  const supplier = json?.SellerDtls || {};
  const buyer = json?.BuyerDtls || {};
  return {
    kind: 'e-invoice',
    format: 'IRP 1.1 JSON',
    supplierState: String(supplier.Stcd ?? ''),
    supplierGstin: String(supplier.Gstin ?? ''),
    buyerState: String(buyer.Stcd ?? ''),
    buyerGstin: String(buyer.Gstin ?? ''),
    placeOfSupply: String(buyer.Pos ?? ''),
    expectedPlaceOfSupply: context.expectedPlaceOfSupply == null ? null : String(context.expectedPlaceOfSupply),
    igstOnIntra: json?.TranDtls?.IgstOnIntra === 'Y',
    supplyType: json?.TranDtls?.SupTyp || '',
    reverseCharge: json?.TranDtls?.RegRev === 'Y',
    documentType: json?.DocDtls?.Typ || '',
    documentDate: json?.DocDtls?.Dt || '',
    items: lines.map((line, index) => ({
      lineNo: String(line.SlNo ?? index + 1),
      quantity: line.Qty == null ? null : number(line.Qty),
      unit: line.Unit == null ? '' : String(line.Unit),
      gross: number(line.TotAmt),
      discount: number(line.Discount),
      taxable: number(line.AssAmt),
      taxRate: number(line.GstRt),
      cgst: number(line.CgstAmt),
      sgst: number(line.SgstAmt),
      igst: number(line.IgstAmt),
      cess: number(line.CesAmt) + number(line.CesNonAdvlAmt),
      cessAdValorem: number(line.CesAmt),
      cessNonAdValorem: number(line.CesNonAdvlAmt),
      stateCess: number(line.StateCesAmt) + number(line.StateCesNonAdvlAmt),
      stateCessAdValorem: number(line.StateCesAmt),
      stateCessNonAdValorem: number(line.StateCesNonAdvlAmt),
      cessRate: number(line.CesRt),
      stateCessRate: number(line.StateCesRt),
      otherCharges: number(line.OthChrg),
      total: number(line.TotItemVal),
    })),
    totals: {
      taxable: number(values.AssVal),
      cgst: number(values.CgstVal),
      sgst: number(values.SgstVal),
      igst: number(values.IgstVal),
      cess: number(values.CesVal) + number(values.CesNonAdVal),
      stateCess: number(values.StCesVal) + number(values.StCesNonAdVal),
      discount: number(values.Discount),
      otherCharges: number(values.OthChrg),
      roundOff: number(values.RndOffAmt),
      total: number(values.TotInvVal),
    },
    discount: {
      amount: number(values.Discount),
      treatment: context.discountTreatment || 'unknown',
      recordedOnInvoice: values.Discount !== undefined,
    },
    source: context.source || null,
  };
}

function normalizeInvoice(invoice, context = {}) {
  if (invoice?.ValDtls || invoice?.ItemList) return normalizeEInvoice(invoice, context);

  const lines = Array.isArray(invoice?.items) ? invoice.items : [];
  const supplierState = String(first(invoice.supplierState, invoice.sellerState, invoice.seller?.stateCode, ''));
  const pos = String(first(invoice.placeOfSupply, invoice.pos, invoice.buyerState, invoice.buyer?.stateCode, ''));
  const gross = (line) => number(first(line.gross, line.grossAmount, line.amount, line.price * line.quantity));
  const invoiceDiscount = number(first(invoice.invoiceDiscount, invoice.discount?.amount, 0));
  const treatment = invoice.discountTreatment || invoice.discount?.treatment || 'unknown';
  return {
    kind: 'invoice',
    format: 'adapter',
    supplierState,
    supplierGstin: String(first(invoice.supplierGstin, invoice.seller?.gstin, '')),
    buyerState: String(first(invoice.buyerState, invoice.buyer?.stateCode, '')),
    buyerGstin: String(first(invoice.buyerGstin, invoice.buyer?.gstin, '')),
    placeOfSupply: pos,
    expectedPlaceOfSupply: context.expectedPlaceOfSupply == null
      ? (invoice.expectedPlaceOfSupply == null ? null : String(invoice.expectedPlaceOfSupply))
      : String(context.expectedPlaceOfSupply),
    igstOnIntra: invoice.igstOnIntra === true,
    supplyType: invoice.supplyType || '',
    reverseCharge: invoice.reverseCharge === true,
    documentType: invoice.documentType || 'INV',
    documentDate: invoice.documentDate || '',
    items: lines.map((line, index) => ({
      lineNo: String(line.lineNo ?? line.serialNumber ?? index + 1),
      quantity: line.quantity == null ? null : number(line.quantity),
      unit: line.unit == null ? '' : String(line.unit),
      gross: gross(line),
      discount: number(first(line.discount, 0)),
      taxable: number(first(line.taxable, line.taxableValue)),
      taxRate: number(first(line.taxRate, line.gstRate)),
      cgst: number(line.cgst),
      sgst: number(line.sgst),
      igst: number(line.igst),
      cess: number(line.cess),
      cessAdValorem: number(first(line.cessAdValorem, line.cess)),
      cessNonAdValorem: number(line.cessNonAdValorem),
      stateCess: number(line.stateCess),
      stateCessAdValorem: number(first(line.stateCessAdValorem, line.stateCess)),
      stateCessNonAdValorem: number(line.stateCessNonAdValorem),
      cessRate: number(line.cessRate),
      stateCessRate: number(line.stateCessRate),
      otherCharges: number(line.otherCharges),
      total: number(first(line.total, line.lineTotal)),
    })),
    totals: {
      taxable: number(first(invoice.totals?.taxable, invoice.totals?.taxableValue)),
      cgst: number(invoice.totals?.cgst),
      sgst: number(invoice.totals?.sgst),
      igst: number(invoice.totals?.igst),
      cess: number(invoice.totals?.cess),
      stateCess: number(invoice.totals?.stateCess),
      discount: number(first(invoice.totals?.discount, invoice.totals?.totalDiscount, invoiceDiscount)),
      otherCharges: number(invoice.totals?.otherCharges),
      roundOff: number(first(invoice.totals?.roundOff, 0)),
      total: number(first(invoice.totals?.total, invoice.totals?.grandTotal)),
    },
    discount: {
      amount: invoiceDiscount,
      treatment,
      recordedOnInvoice: invoice.discountRecordedOnInvoice !== false,
    },
    source: context.source || invoice.source || null,
  };
}

module.exports = { normalizeInvoice, normalizeEInvoice, number };
