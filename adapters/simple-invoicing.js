'use strict';
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const PIN = 'b5e4a88d9cd91721d6190cef2180848a2b530a6f';
function run(input) {
  const root = process.env.GSTPROOF_SIMPLE_ROOT;
  if (!root) throw new Error('Set GSTPROOF_SIMPLE_ROOT to the pinned upstream checkout');
  const pin = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  if (pin !== PIN) throw new Error(`Expected ${PIN}, found ${pin}`);
  const dirty = execFileSync('git', ['-C', root, 'status', '--porcelain', '--untracked-files=no'], {encoding: 'utf8'}).trim();
  if (dirty) throw new Error('Upstream tracked files must remain unmodified');
  const output = execFileSync(process.env.GSTPROOF_SIMPLE_PYTHON || 'python3', [path.join(__dirname, 'simple-invoicing.py')], { input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, GSTPROOF_SIMPLE_ROOT: root } });
  return JSON.parse(output.slice(output.indexOf('{')));
}
function prepareInput(input) { return {...input, invoiceDiscount: 0, discount: {amount: 0, treatment: 'pre-supply'}, expectedPlaceOfSupply: input.placeOfSupply, items: input.items.map(item => ({...item, discount: 0}))}; }
module.exports = { name: 'Simple Invoicing', pin: PIN, run, prepareInput };
