'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const pin='68c1fc07db133d87e024a86f20674a924bdf4153'; let calculate;
function load(){
 if(calculate)return calculate;
 const root=process.env.GSTPROOF_UTILS_ROOT;
 if(!root)throw Error('Set GSTPROOF_UTILS_ROOT');
 if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin||execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error('Incorrect or modified target checkout');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gstproof-utils-'));
 try {const output=path.join(temp,'invoice.cjs'); execFileSync('npx',['--yes','esbuild@0.25.12',path.join(root,'src/invoice.ts'),'--bundle','--platform=node','--format=cjs',`--outfile=${output}`],{stdio:'pipe'}); calculate=require(output).calculateInvoice;} finally {fs.rmSync(temp,{recursive:true,force:true});}
 return calculate;
}
function prepareInput(input){return {...input,expectedPlaceOfSupply:input.placeOfSupply,invoiceDiscount:0,discount:{amount:0,treatment:'pre-supply'},items:input.items.map(i=>({...i,discount:0}))};}
function run(input){
 const result=load()({items:input.items.map(i=>({name:i.description,quantity:i.quantity,unitPrice:i.rate,gstRate:i.gstRate,discount:i.discount})),interstate:input.supplierState!==input.placeOfSupply,roundOff:false});
 return {supplierState:input.supplierState,buyerState:input.buyerState,placeOfSupply:input.placeOfSupply,expectedPlaceOfSupply:input.placeOfSupply,documentType:'INV',discount:{amount:0,treatment:'pre-supply'},items:result.items.map((i,n)=>({lineNo:String(n+1),gross:i.gross,discount:i.discount,taxable:i.taxableValue,taxRate:i.rate,cgst:i.cgst,sgst:i.sgst,igst:i.igst,cess:i.cess,total:i.lineTotal})),totals:{taxable:result.totalTaxableValue,cgst:result.totalCGST,sgst:result.totalSGST,igst:result.totalIGST,cess:result.totalCess,discount:0,roundOff:result.roundOff,total:result.grandTotal}};
}
module.exports={name:'india-invoice-utils',pin,run,prepareInput};
