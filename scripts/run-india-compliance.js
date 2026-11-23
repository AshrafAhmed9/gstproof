'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {checkInvoice}=require('../src/engine');
const roots=[['GSTPROOF_IC_ROOT','2a5530bf542a2c321e56f87a9517235b2fa410c6'],['GSTPROOF_FRAPPE_ROOT','2a8ec080d4392fd0a032af4452e7f9373ffbb58c'],['GSTPROOF_ERPNEXT_ROOT','2a98abcac708a9f782abd8f10c46e3bc5c12e623']];
for(const [key,pin] of roots){const root=process.env[key];if(!root)throw Error(`Set ${key}`);if(execFileSync('git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==pin||execFileSync('git',['-C',root,'status','--porcelain','--untracked-files=no'],{encoding:'utf8'}).trim())throw Error(`${key}: incorrect or modified checkout`);}
const python=process.env.GSTPROOF_IC_PYTHON||'python3';
const output=execFileSync(python,[path.join(__dirname,'../adapters/india-compliance.py')],{encoding:'utf8',env:{...process.env,PYTHONPATH:roots.map(([key])=>process.env[key]).join(path.delimiter)}});
const generated=JSON.parse(output), checked=checkInvoice(generated,{expectedPlaceOfSupply:'27',source:`India Compliance @ ${roots[0][1]}`});
const run={target:'India Compliance',pins:Object.fromEntries(roots),case:'synthetic-intrastate-one-line',generated,checked};
fs.mkdirSync(path.join(__dirname,'../runs/targets/india-compliance'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'../runs/targets/india-compliance/run.json'),JSON.stringify(run,null,2)+'\n');
const errors=checked.findings.filter(f=>f.severity==='error').length, notes=checked.findings.filter(f=>f.severity==='rounding note').length;
console.log(`India Compliance native generator: 1 synthetic case, ${errors} errors, ${notes} notes`);
if(errors)process.exitCode=1;
