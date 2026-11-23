'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{checkInvoice}=require('../../src/engine');
const roots=[['GSTPROOF_IC_ROOT','2a5530bf542a2c321e56f87a9517235b2fa410c6'],['GSTPROOF_FRAPPE_ROOT','2a8ec080d4392fd0a032af4452e7f9373ffbb58c'],['GSTPROOF_ERPNEXT_ROOT','2a98abcac708a9f782abd8f10c46e3bc5c12e623']];
for(const [key,pin] of roots){const root=process.env[key];if(!root)throw Error(`Set ${key}`);if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin||execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error(`${key}: pin or cleanliness mismatch`);}
const cases=[];
for(const supply of ['intra','inter'])for(const discounted of [false,true])for(const pattern of ['single','mixed'])for(let n=0;n<40;n++){
 const items=[{gross:100+n*20,discount:discounted?20:0,rate:5}];if(pattern==='mixed')items.push({gross:200+n*20,discount:0,rate:18});
 cases.push({id:`${supply}-${discounted?'discount':'control'}-${pattern}-${n+1}`,supply,discounted,pattern,items});
}
const raw=execFileSync(process.env.GSTPROOF_IC_PYTHON||'python3',[path.join(__dirname,'india-compliance.py')],{input:JSON.stringify(cases),encoding:'utf8',maxBuffer:20*1024*1024,env:{...process.env,PYTHONPATH:roots.map(([key])=>process.env[key]).join(path.delimiter)}});
const counts={},results=raw.trim().split('\n').map(s=>{const row=JSON.parse(s);if(row.harnessError)return row; const result=checkInvoice(row.document,{expectedPlaceOfSupply:row.case.supply==='intra'?'27':'07',source:'India Compliance native EInvoiceData'});row.findings=result.findings.map(({ruleId,field,expected,actual,difference,severity})=>({ruleId,field,expected,actual,difference,severity}));for(const f of row.findings){const key=`${f.ruleId}:${f.severity}`;counts[key]=(counts[key]||0)+1;}return row;});
const summary={attempted:cases.length,completed:results.filter(x=>!x.harnessError).length,harnessErrors:results.filter(x=>x.harnessError).length,casesWithErrors:results.filter(x=>x.findings?.some(f=>f.severity==='error')).length,casesWithNotes:results.filter(x=>x.findings?.some(f=>f.severity==='rounding note')).length};
console.log('Replay: '+require('./output').writeReplay('india-compliance','run',{pins:Object.fromEntries(roots),design:'2 supply × 2 precomputed discount states × 2 rate patterns × 40 values',summary,counts,cases:results}));console.log(JSON.stringify(summary));console.log(JSON.stringify(counts));
