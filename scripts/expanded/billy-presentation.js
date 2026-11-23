'use strict';
// Re-execute upstream currency formatting on the preserved discounted-total cases.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process'),{stripTypeScriptTypes}=require('node:module');
const root=process.env.GSTPROOF_BILLY_ROOT,pin='2ea6f2780219aae71f30521e9ecf6ae1356ebb8d';
if(!root || execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin || execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error('Set GSTPROOF_BILLY_ROOT to the clean pinned checkout');
let currency=fs.readFileSync(path.join(root,'packages/invoice-core/src/currencies.ts'),'utf8').replaceAll('export ','');
let invoice=fs.readFileSync(path.join(root,'packages/invoice-core/src/invoice.ts'),'utf8').replace(/^import .*$/gm,'').replaceAll('export ','');
const code=stripTypeScriptTypes(currency+'\n'+invoice,{mode:'strip'});
const rows=require('../../runs/expanded/billy/baseline.json').casesWithFindings.filter(r=>r.findings.some(f=>f.ruleId==='GST-CALCULATION-AFTER-DISCOUNT'));
const out=rows.map(row=>{const context={data:{lineItems:row.items,taxRate:row.rate,discountRate:row.discountRate,options:{showCGST:row.intra,showSGST:row.intra,showIGST:!row.intra}},result:null};vm.runInNewContext(code+'\nconst totals=calculateTotals(data); result={native:totals,display:{subtotal:formatCurrency(totals.subtotal,"INR"),discount:formatCurrency(totals.discountAmount,"INR"),cgst:formatCurrency(totals.cgstAmount,"INR"),sgst:formatCurrency(totals.sgstAmount,"INR"),total:formatCurrency(totals.total,"INR")}};',context);return {caseId:row.caseId,items:row.items,rate:row.rate,discountRate:row.discountRate,...context.result,checker:row.findings.find(f=>f.ruleId==='GST-CALCULATION-AFTER-DISCOUNT')};});
console.log('Replay: '+require('./output').writeReplay('billy','presentation',out));console.log(JSON.stringify(out.map(({caseId,display,checker})=>({caseId,display,checkerExpected:checker.expected}))));
