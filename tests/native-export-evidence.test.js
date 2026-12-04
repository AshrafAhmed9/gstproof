'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { checkInvoice } = require('../src/engine');
const { cases } = require('./fixtures/twinntechies-native-exports.json');

test('a total-only comparison misses the repeated discount in the upstream export', () => {
  const { upstream, localFix } = cases.repeatedDiscount;
  const totalOnlyMatches = (invoice) => (
    invoice.ItemList.reduce((sum, item) => sum + item.TotItemVal, 0) === invoice.ValDtls.TotInvVal
  );
  assert.equal(totalOnlyMatches(upstream), true);
  assert.equal(totalOnlyMatches(localFix), true);

  const finding = checkInvoice(upstream).findings.find(({ ruleId }) => ruleId === 'IRP-2189');
  assert.ok(finding, 'expected the exported totals to fail the IRP arithmetic check');
  assert.equal(finding.field, 'ValDtls.TotInvVal');
  assert.equal(finding.expected, 962);
  assert.equal(finding.actual, 1062);
  assert.equal(finding.difference, 100);
  assert.equal(localFix.ValDtls.Discount, 0);
  assert.equal(localFix.ValDtls.TotInvVal, upstream.ValDtls.TotInvVal);
  assert.deepEqual(checkInvoice(localFix).findings, []);
});

test('trusted transaction context catches the wrong exported place of supply', () => {
  const { upstream, localFix } = cases.placeOfSupplyOverride;
  const context = { expectedPlaceOfSupply: '29' };
  assert.deepEqual(checkInvoice(upstream).findings, []);

  const [finding] = checkInvoice(upstream, context).findings;
  assert.equal(finding.field, 'BuyerDtls.Pos');
  assert.equal(finding.actual, '27');
  assert.equal(finding.expected, '29');
  assert.deepEqual(checkInvoice(localFix, context).findings, []);
  assert.equal(localFix.ValDtls.IgstVal, 1800);
  assert.equal(localFix.ValDtls.TotInvVal, upstream.ValDtls.TotInvVal);
});

test('the buyer-state default emits the same invoice before and after the fix', () => {
  const { upstream, localFix } = cases.buyerStateDefault;
  assert.deepEqual(upstream, localFix);
  assert.deepEqual(checkInvoice(upstream).findings, []);
});
