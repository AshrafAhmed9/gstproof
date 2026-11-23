'use strict';
// Execute the upstream browser calculation handler with a minimal form/event shim.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const pin = 'dcce9b6075e1e4d1fce373af0198ecbdecaeb3e6';
function prepareInput(input) { return {...input, supplierState:'27', buyerState:'27', placeOfSupply:'27', expectedPlaceOfSupply:'27', invoiceDiscount:0, discount:{amount:0,treatment:'pre-supply'}, items:[{...input.items[0],quantity:1,discount:0}]}; }
function run(input) {
 const root=process.env.GSTPROOF_TECH_ROOT;
 if (!root) throw Error('Set GSTPROOF_TECH_ROOT');
 if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin || execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim()) throw Error('Incorrect or modified target checkout');
 const it=input.items[0], values={'#invoiceorder-btp_state':'12'}, handlers={};
 const lineTotal={value:(it.rate*it.quantity).toFixed(2)};
 function $(selector) {
  if(typeof selector==='function') {selector();return;}
  if(selector===lineTotal) return {val:()=>lineTotal.value};
  if(selector==='body') return {on:()=>{}};
  if(selector==='.td_item_total') return {each:fn=>fn.call(lineTotal,0,lineTotal)};
  return {click:fn=>{handlers[selector]=fn;},on:()=>{},val(v){if(v===undefined)return values[selector];values[selector]=v;return this;},data:k=>({cgst:it.gstRate/2,sgst:it.gstRate/2,igst:it.gstRate})[k]};
 }
 vm.runInNewContext(fs.readFileSync(path.join(root,'web/js/site.js'),'utf8'), {jQuery:$,$,document:{body:'body'}},{timeout:1000});
 handlers['#td_calculate']({});
 const n=k=>Number(values['#invoiceorder-'+k]||0);
 return {supplierState:'27',buyerState:'27',placeOfSupply:'27',expectedPlaceOfSupply:'27',documentType:'INV',discount:{amount:0,treatment:'pre-supply'},items:[{lineNo:'1',gross:Number(lineTotal.value),discount:0,taxable:n('total_before_tax'),taxRate:it.gstRate,cgst:n('cgst'),sgst:n('sgst'),igst:n('igst'),total:n('total_amount_after_tax')}],totals:{taxable:n('total_before_tax'),cgst:n('cgst'),sgst:n('sgst'),igst:n('igst'),discount:0,roundOff:0,total:n('grabd_total')}};
}
module.exports={name:'Technodweep GST Invoice',pin,run,prepareInput};
