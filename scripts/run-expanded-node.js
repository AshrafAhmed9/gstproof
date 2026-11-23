'use strict';
// Bounded synthetic exercise of pinned upstream calculation code; see runs/expanded/*/summary.md.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {stripTypeScriptTypes}=require('node:module');
const {checkInvoice}=require('../src/engine');
const {writeReplay}=require('./expanded/output');
const target=process.argv[2];
const config={billy:{env:'GSTPROOF_BILLY_ROOT',pin:'2ea6f2780219aae71f30521e9ecf6ae1356ebb8d'},technodweep:{env:'GSTPROOF_TECH_ROOT',pin:'dcce9b6075e1e4d1fce373af0198ecbdecaeb3e6'}}[target];
if(!config) throw Error('Usage: node scripts/run-expanded-node.js billy|technodweep');
const root=process.env[config.env]; if(!root)throw Error('Set '+config.env);
if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==config.pin || execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim()) throw Error('Wrong or modified target checkout');
let source=fs.readFileSync(path.join(root,target==='billy'?'packages/invoice-core/src/invoice.ts':'web/js/site.js'),'utf8');
if(target==='billy') {const start=source.indexOf('export function calculateLineItemAmount');if(start<0 || !source.includes('export function calculateTotals'))throw Error('source anchors missing');source=stripTypeScriptTypes(source.slice(start).replaceAll('export function ','function '),{mode:'strip'});}
function native(items,rate,discountRate,intra){
 if(target==='billy') {const context={data:{lineItems:items,taxRate:rate,discountRate,options:{showCGST:intra,showSGST:intra,showIGST:!intra}},result:null};vm.runInNewContext(source+'\nresult = calculateTotals(data);',context,{timeout:1000});return JSON.parse(JSON.stringify(context.result));}
 const values={'#invoiceorder-btp_state':intra?'12':'1'},handlers={},lines=items.map(item=>({value:(item.quantity*item.rate).toFixed(2)}));
 function $(selector){if(typeof selector==='function'){selector();return;}if(lines.includes(selector))return {val:()=>selector.value};if(selector==='body')return {on:()=>{}};if(selector==='.td_item_total')return {each:fn=>lines.forEach((line,i)=>fn.call(line,i,line))};return {click:fn=>{handlers[selector]=fn;},on:()=>{},val(v){if(v===undefined)return values[selector];values[selector]=v;return this;},data:k=>({cgst:rate/2,sgst:rate/2,igst:rate})[k]};}
 vm.runInNewContext(source,{jQuery:$,$,document:{body:'body'}},{timeout:1000});handlers['#td_calculate']({});const n=k=>Number(values['#invoiceorder-'+k]||0);return {subtotal:n('total_before_tax'),cgstAmount:n('cgst'),sgstAmount:n('sgst'),igstAmount:n('igst'),total:n('grabd_total')};
}
const rows=[];let controlsDetected=0;
// 2 supply contexts × 5 rates × 3 line counts × 2 discount settings (Billy) × 10 amounts.
for(const intra of [true,false])for(const rate of [0,5,12,18,28])for(const count of [1,2,3])for(const discountRate of target==='billy'?[0,10]:[0])for(let k=0;k<(target==='billy'?10:20);k++){
 const items=Array.from({length:count},(_,i)=>({quantity:1+(k+i)%4,rate:50+((k*37+i*73+rate*3)%901)}));
 const result=native(items,rate,discountRate,intra), discount=result.discountAmount||0, taxable=result.subtotal-discount;
 // Both targets return invoice totals, not per-line tax. Represent as one aggregate line;
 // taxable and line total are adapter-derived, not native exported fields.
 const invoice={supplierState:'27',buyerState:intra?'27':'29',placeOfSupply:intra?'27':'29',expectedPlaceOfSupply:intra?'27':'29',documentType:'INV',discount:{amount:discount,treatment:'pre-supply'},items:[{lineNo:'1',gross:result.subtotal,discount:0,taxable,taxRate:rate,cgst:result.cgstAmount,sgst:result.sgstAmount,igst:result.igstAmount,total:result.total}],totals:{taxable,cgst:result.cgstAmount,sgst:result.sgstAmount,igst:result.igstAmount,discount,roundOff:0,total:result.total}};
 const checked=checkInvoice(invoice,{expectedPlaceOfSupply:invoice.placeOfSupply,discountTreatment:'pre-supply',source:target+' @ '+config.pin});
 const findings=checked.findings.map(({ruleId,field,severity,expected,actual,difference})=>({ruleId,field,severity,expected,actual,difference}));
 // Deliberate mutation is a checker positive control, never a target result.
 const faulty=structuredClone(invoice);faulty.items[0].total+=100;
 if(checkInvoice(faulty,{expectedPlaceOfSupply:invoice.placeOfSupply,discountTreatment:'pre-supply'}).findings.some(f=>f.severity==='error'))controlsDetected++;
 rows.push({caseId:`${target}-${rows.length+1}`,intra,rate,discountRate,items,native:result,findings});
}
const counts={cases:rows.length,errors:rows.reduce((n,r)=>n+r.findings.filter(f=>f.severity==='error').length,0),roundingNotes:rows.reduce((n,r)=>n+r.findings.filter(f=>f.severity==='rounding note').length,0),casesWithErrors:rows.filter(r=>r.findings.some(f=>f.severity==='error')).length,positiveControlsDetected:controlsDetected};
const bulk=JSON.stringify(rows);
const out={target,pin:config.pin,counts,bulkCasesSha256:createHash('sha256').update(bulk).digest('hex'),casesWithFindings:rows.filter(r=>r.findings.length)};
const name=process.argv[3] || 'replay'; if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid output label');
console.log('Replay: '+writeReplay(target,name,out));console.log(JSON.stringify(counts));
