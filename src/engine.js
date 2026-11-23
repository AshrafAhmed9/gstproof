'use strict';

const rules = require('../rules');
const { normalizeInvoice } = require('./normalize');

function checkInvoice(input, context = {}) {
  const invoice = normalizeInvoice(input, context);
  const findings = rules.flatMap((rule) => rule.check(invoice) || []);
  return { invoice, findings };
}

module.exports = { checkInvoice, rules };
