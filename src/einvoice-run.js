'use strict';

const { checkInvoice } = require('./engine');

function checkEInvoice(input, { expectedPlaceOfSupply, contextLabel = 'Expected place of supply', source, caseId, inputFile = null }) {
  if (expectedPlaceOfSupply !== undefined && !/^(0[1-9]|[12][0-9]|3[0-8]|96|97)$/.test(expectedPlaceOfSupply)) {
    throw new Error(`${contextLabel} must be a two-digit state or territory code (01–38, 96 or 97).`);
  }
  const payload = input?.doc && !input?.ItemList ? input.doc : input;
  validateCheckJsonPayload(payload);
  const checked = checkInvoice(payload, { source, expectedPlaceOfSupply });
  const cases = [{ caseId, input: payload, invoice: checked.invoice, findings: checked.findings }];
  addFindingIds(cases);
  const run = { tool: 'gstproof', adapter: null, inputFile, pin: null, seed: null, cases, summary: summarize(cases) };
  if (expectedPlaceOfSupply !== undefined) run.expectedPlaceOfSupply = expectedPlaceOfSupply;
  return run;
}

function validateCheckJsonPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)
    || !Array.isArray(payload.ItemList) || payload.ItemList.length === 0
    || !payload.ValDtls || typeof payload.ValDtls !== 'object' || Array.isArray(payload.ValDtls)) {
    throw new Error('Unsupported input. Supply an e-invoice object with a non-empty ItemList and ValDtls, or a wrapper with that object in doc.');
  }
  const numeric = (value) => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== ''))
    && Number.isFinite(Number(value));
  const requiredLineFields = ['TotAmt', 'AssAmt', 'GstRt', 'TotItemVal'];
  if (!payload.SellerDtls?.Stcd || !payload.BuyerDtls?.Pos || !numeric(payload.ValDtls.TotInvVal)
    || payload.ItemList.some((line) => !line || typeof line !== 'object'
      || requiredLineFields.some((field) => !numeric(line[field])))) {
    throw new Error('Unsupported or incomplete invoice. SellerDtls.Stcd, BuyerDtls.Pos, ValDtls.TotInvVal and each line’s TotAmt, AssAmt, GstRt and TotItemVal are required for these checks.');
  }
}

function summarize(cases) {
  const findings = cases.flatMap((item) => item.findings);
  return {
    errors: findings.filter((finding) => finding.severity === 'error').length,
    roundingNotes: findings.filter((finding) => finding.severity === 'rounding note').length,
    cleanCases: cases.filter((item) => item.findings.every((finding) => finding.severity !== 'error')).length,
  };
}

function addFindingIds(cases) {
  let nextId = 1;
  for (const row of cases) for (const finding of row.findings) finding.id = `finding-${String(nextId++).padStart(5, '0')}`;
}

module.exports = { addFindingIds, checkEInvoice, summarize };
