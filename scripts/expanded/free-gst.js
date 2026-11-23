'use strict';
// Fixed Cartesian design: 2 locations × 2 discount states × 2 rate patterns × 2 price modes × 20 amounts.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=process.env.GSTCHECK_FREE_GST_ROOT;
if(!root)throw Error('GSTCHECK_FREE_GST_ROOT required');
const pin='a550d9ee6c4c9618833e091d08d048066bafb30c';
if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin||execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error('Target pin or cleanliness mismatch');
const adapter=require('../../adapters/free-gst'),{checkInvoice}=require('../../src/engine');
(async()=>{
 const cases=[],counts={}, errors=[];
 for(const supply of ['intra','inter'])for(const discounted of [false,true])for(const pattern of ['single','mixed'])for(const inclusive of [false,true])for(let n=0;n<20;n++){
  const items=[{description:'Synthetic goods A',quantity:1,rate:100+n*17,gstRate:5}];
  if(pattern==='mixed')items.push({description:'Synthetic goods B',quantity:1,rate:200+n*11,gstRate:18});
  const input={caseId:`${supply}-${discounted?'discount':'control'}-${pattern}-${inclusive?'inclusive':'exclusive'}-${n+1}`,supplierState:'27',buyerState:supply==='intra'?'27':'07',placeOfSupply:supply==='intra'?'27':'07',invoiceDiscount:discounted?25:0,taxInclusive:inclusive,items};
  const strata=`${supply}/${discounted?'discount':'control'}/${pattern}/${inclusive?'inclusive':'exclusive'}`;
  try{const doc=await adapter.run(input);const checked=checkInvoice(doc,{expectedPlaceOfSupply:input.placeOfSupply,source:`Free-GST @ ${pin}`}); const row={id:input.caseId,strata,input,document:doc,findings:checked.findings.map(({ruleId,field,expected,actual,difference,severity})=>({ruleId,field,expected,actual,difference,severity}))};cases.push(row);for(const f of row.findings){const k=`${f.ruleId}:${f.severity}`;counts[k]=(counts[k]||0)+1;}if(row.findings.some(x=>x.severity==='error'))errors.push(row);}catch(e){cases.push({id:input.caseId,strata,input,harnessError:e.message});}
 }
 const result={pin,design:'2 supply × 2 header-discount × 2 rate patterns × 2 price modes × 20 values',cases,counts,summary:{attempted:cases.length,completed:cases.filter(x=>!x.harnessError).length,harnessErrors:cases.filter(x=>x.harnessError).length,casesWithErrors:errors.length,casesWithNotes:cases.filter(x=>x.findings?.some(f=>f.severity==='rounding note')).length}};
 const file=require('./output').writeReplay('free-gst','run',result);console.log('Replay: '+file);console.log(JSON.stringify(result.summary));console.log(JSON.stringify(counts));
})().catch(e=>{console.error(e);process.exitCode=1});
