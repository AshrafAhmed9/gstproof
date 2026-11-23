'use strict';
const input = document.querySelector('#json');
const output = document.querySelector('#output');
const contextBox = document.querySelector('#context');
const inputSource = document.querySelector('#input-source');
let trustedContext = null;
let inputVersion = 0;
function el(tag, text, className) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (className) e.className = className; return e; }
function message(text, isError = true) { output.replaceChildren(el('div', text, `status${isError ? ' error' : ''}`)); }
function displayValue(value, finding) {
  if (value == null) return '—';
  if (typeof value === 'number' && /\.(Qty|GstRt)$/.test(finding.field)) return `${value}${finding.field.endsWith('.GstRt') ? '%' : ''}`;
  if (typeof value === 'number' && !finding.field.includes('Pos')) return new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}).format(value);
  return String(value);
}
function check() {
  try {
    const parsed = JSON.parse(input.value);
    const payload = parsed?.doc && !parsed?.ItemList ? parsed.doc : parsed;
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Array.isArray(payload.ItemList) || !payload.ItemList.length || !payload.ValDtls || typeof payload.ValDtls !== 'object' || Array.isArray(payload.ValDtls)) {
      message('Unsupported input. Supply an e-invoice object with a non-empty ItemList and ValDtls, or a wrapper with that object in doc.'); return;
    }
    const requiredLine = ['TotAmt', 'AssAmt', 'GstRt', 'TotItemVal'];
    const numeric = value => value !== null && value !== '' && Number.isFinite(Number(value));
    if (!payload.SellerDtls?.Stcd || !payload.BuyerDtls?.Pos || !numeric(payload.ValDtls.TotInvVal) || payload.ItemList.some(line => !line || typeof line !== 'object' || requiredLine.some(key => !numeric(line[key])))) {
      message('Unsupported or incomplete invoice. SellerDtls.Stcd, BuyerDtls.Pos, ValDtls.TotInvVal and each line’s TotAmt, AssAmt, GstRt and TotItemVal are required for these checks.'); return;
    }
    const findings = GSTProof.checkInvoice(payload, trustedContext || {}).findings;
    const errors = findings.filter(x => x.severity === 'error').length;
    const notes = findings.filter(x => x.severity === 'rounding note').length;
    output.replaceChildren(el('div', errors ? `${errors} ${errors === 1 ? 'finding' : 'findings'} above tolerance${notes ? ` · ${notes} rounding ${notes === 1 ? 'note' : 'notes'}` : ''}` : notes ? `No findings above tolerance · ${notes} rounding ${notes === 1 ? 'note' : 'notes'}` : 'No findings in the supported checks', `status${errors ? ' error' : ''}`));
    for (const f of findings) {
      const section = el('article', null, 'finding');
      section.append(el('div', `${f.severity === 'rounding note' ? 'ROUNDING NOTE' : 'FINDING'} · ${f.ruleId}`, 'rule'), el('h3', f.message), el('p', f.rule));
      const dl = el('dl', null, 'details');
      for (const [label,value] of [['Field',f.field],['Expected',displayValue(f.expected,f)],['Actual',displayValue(f.actual,f)]]) { dl.append(el('dt',label),el('dd',value)); }
      if (typeof f.difference === 'number' && Number.isFinite(f.difference) && typeof f.expected === 'number' && typeof f.actual === 'number') { dl.append(el('dt','Difference'),el('dd',displayValue(f.difference,f))); }
      section.append(dl);
      const urls = [...new Set((f.source || '').match(/https?:\/\/[^\s;]+/g) || [])];
      for (const [i,url] of urls.entries()) { const a=el('a', urls.length > 1 ? `Source ${i+1}` : 'Rule source'); a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; section.append(a,document.createTextNode('  ')); }
      output.append(section);
    }
  } catch (error) { message(error instanceof SyntaxError ? `Invalid JSON: ${error.message}` : `Could not check this invoice: ${error.message}`); }
}
function resetContext() { trustedContext=null; contextBox.hidden=true; }
input.addEventListener('input', () => { inputVersion += 1; inputSource.textContent = 'Your pasted or edited JSON'; resetContext(); });
document.querySelector('#check').addEventListener('click', () => { inputVersion += 1; check(); });
document.querySelector('#clear').addEventListener('click',()=>{inputVersion += 1;input.value='';inputSource.textContent='No invoice selected';resetContext();message('Paste or choose an invoice to start.',false);input.focus();});
for (const button of document.querySelectorAll('[data-sample]')) button.addEventListener('click',()=>{inputVersion += 1;const name=button.dataset.sample;inputSource.textContent=`Synthetic example: ${button.textContent.toLowerCase()}`;input.value=JSON.stringify(GSTProofSamples[name],null,2);trustedContext=name==='place-of-supply'?{expectedPlaceOfSupply:'29'}:null;contextBox.hidden=!trustedContext;check();});
async function readFile(file) { if (!file) return; const version = ++inputVersion; resetContext(); try { const text = await file.text(); if (version !== inputVersion) return; input.value=text; inputSource.textContent='Your selected file'; check(); } catch { if (version === inputVersion) message('Could not read the selected file.'); } }
document.querySelector('#file').addEventListener('change',e=>{readFile(e.target.files[0]);e.target.value='';});
for (const type of ['dragenter','dragover']) input.addEventListener(type,e=>{e.preventDefault();input.classList.add('drag');});
for (const type of ['dragleave','drop']) input.addEventListener(type,e=>{e.preventDefault();input.classList.remove('drag');});
input.addEventListener('drop',e=>readFile(e.dataTransfer.files[0]));

// Start with the synthetic repeated-discount example; later input replaces it.
document.querySelector('[data-sample=twinntechies]').click();
