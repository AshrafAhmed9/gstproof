'use strict';

const IRP_URL = 'https://einvoice6.gst.gov.in/content/validation-rules/';
const IRP_VALUES_URL = 'https://einvoice6.gst.gov.in/content/validation-rules-for-e-invoicing-that-you-must-take-care-to-avoid-errors/';
const CGST_URL = 'https://cbic-gst.gov.in/hindi/CGST-bill-e.html';
const IGST_URL = 'https://cbic-gst.gov.in/hindi/IGST-bill-e.html';

function money(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function finding(rule, field, expected, actual, message, options = {}) {
  const difference = money(Number(actual) - Number(expected));
  const tolerance = options.tolerance ?? 0;
  const severity = Math.abs(difference) <= tolerance
    ? (difference === 0 ? 'pass' : 'rounding note')
    : 'error';
  if (severity === 'pass') return null;
  return {
    ruleId: rule.id,
    field,
    expected: money(expected),
    actual: money(actual),
    difference,
    tolerance,
    severity,
    message,
    rule: rule.description,
    source: rule.source,
    invoice: options.invoice,
    minimalInvoice: options.minimalInvoice,
  };
}

function sum(items, key) {
  return money(items.reduce((total, item) => total + (Number(item[key]) || 0), 0));
}

function optionalNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

module.exports = { IRP_URL, IRP_VALUES_URL, CGST_URL, IGST_URL, money, finding, sum, optionalNumber };
