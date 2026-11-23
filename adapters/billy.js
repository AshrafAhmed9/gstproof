'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {stripTypeScriptTypes}=require('node:module'), {execFileSync}=require('node:child_process');
const pin='2ea6f2780219aae71f30521e9ecf6ae1356ebb8d';
function prepareInput(input){return {...input,expectedPlaceOfSupply:input.placeOfSupply,invoiceDiscount:0,discount:{amount:0,treatment:'pre-supply'},items:[{...input.items[0],quantity:1,discount:0}]};}
function run(input){
 const root=process.env.GSTPROOF_BILLY_ROOT;
 if(!root)throw Error('Set GSTPROOF_BILLY_ROOT');
 if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin||execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error('Incorrect or modified target checkout');
 const source=fs.readFileSync(path.join(root,'packages/invoice-core/src/invoice.ts'),'utf8');
 const start=source.indexOf('export function calculateLineItemAmount');
 if(start<0 || !source.includes('export function calculateTotals'))throw Error('Upstream source anchors changed');
 const code=stripTypeScriptTypes(source.slice(start).replaceAll('export function ','function '),{mode:'strip'});
 const item=input.items[0], interstate=input.supplierState!==input.placeOfSupply;
 const context={data:{lineItems:[{quantity:item.quantity,rate:item.rate}],taxRate:item.gstRate,discountRate:0,options:{showCGST:!interstate,showSGST:!interstate,showIGST:interstate}},result:null};
 vm.runInNewContext(code+'\nresult = calculateTotals(data);',context,{timeout:1000});
 const t=context.result;
 return {supplierState:input.supplierState,buyerState:input.buyerState,placeOfSupply:input.placeOfSupply,expectedPlaceOfSupply:input.placeOfSupply,documentType:'INV',discount:{amount:0,treatment:'pre-supply'},items:[{lineNo:'1',gross:t.subtotal,discount:0,taxable:t.subtotal,taxRate:item.gstRate,cgst:t.cgstAmount,sgst:t.sgstAmount,igst:t.igstAmount,total:t.total}],totals:{taxable:t.subtotal,cgst:t.cgstAmount,sgst:t.sgstAmount,igst:t.igstAmount,discount:0,roundOff:0,total:t.total}};
}
module.exports={name:'Billy',pin,prepareInput,run};
