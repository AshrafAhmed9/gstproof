'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { checkInvoice } = require('../src/engine');
const root = path.resolve(__dirname, '..');
const browser = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'engine.bundle.js'), 'utf8'), browser);
for (const [name, context, expected] of [['clean',{},[]], ['twinntechies',{},['IRP-2189','IRP-2189-DISCOUNT-DOUBLE-COUNT']], ['place-of-supply',{expectedPlaceOfSupply:'29'},['IGST-7-8/IRP-2172-2174']]]) {
  test(`${name}: browser engine matches Node`, () => {
    const sample=JSON.parse(fs.readFileSync(path.join(root,'samples',`${name}.json`),'utf8'));
    const result=browser.GSTProof.checkInvoice(sample,context);
    assert.deepEqual(JSON.parse(JSON.stringify(result)),JSON.parse(JSON.stringify(checkInvoice(sample,context))));
    assert.deepEqual(Array.from(result.findings, f=>f.ruleId),expected);
    if(name==='place-of-supply') assert.equal(checkInvoice(sample).findings.some(f=>f.field==='BuyerDtls.Pos'),false);
  });
}
