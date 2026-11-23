'use strict';
// Deliberately alter generated output solely to prove IRP-2189 executes.
const fs=require('node:fs'),path=require('node:path'),{checkInvoice}=require('../../src/engine');
for(const name of ['free-gst','india-compliance']) {
 const dir=path.join(__dirname,'../../runs/expanded',name),run=JSON.parse(fs.readFileSync(path.join(dir,'run.json')));
 const row=run.cases.find(x=>x.document&&!x.findings?.length);if(!row)throw Error(`${name}: clean target case missing`);
 const invoice=structuredClone(row.document);invoice.ValDtls.TotInvVal+=10;
 const detected=checkInvoice(invoice,{expectedPlaceOfSupply:invoice.BuyerDtls.Pos}).findings.filter(f=>f.ruleId==='IRP-2189'&&f.severity==='error').map(({ruleId,field,expected,actual,difference,severity})=>({ruleId,field,expected,actual,difference,severity}));
 if(!detected.length)throw Error(`${name}: positive control not detected`);
 require('./output').writeReplay(name,'checker-positive-control',{kind:'checker positive control: deliberately modified target output, not a target defect',sourceCase:row.id||row.case.id,change:'Added 10 rupees to ValDtls.TotInvVal',findings:detected});
 console.log(`${name}: checker positive control detected`);
}
