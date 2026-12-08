'use strict';
const input = document.querySelector('#json');
const output = document.querySelector('#output');
const contextBox = document.querySelector('#context');
const inputSource = document.querySelector('#input-source');
const expectedPos = document.querySelector('#expected-pos');
const reportExport = document.querySelector('#export');
const checkButton = document.querySelector('#check');
const download = document.querySelector('#download');
const fileStatus = document.querySelector('#file-status');
const sampleButtons = document.querySelectorAll('[data-sample]');
let sampleContext = false;
let currentRun = null;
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
  currentRun = null;
  reportExport.hidden = true;
  try {
    currentRun = GSTProof.checkEInvoice(JSON.parse(input.value), {
      expectedPlaceOfSupply: expectedPos.value.trim() || undefined,
      caseId: 'invoice.json',
    });
    const { cases: [{ findings }], summary: { errors, roundingNotes: notes } } = currentRun;
    output.replaceChildren(el('div', errors ? `${errors} ${errors === 1 ? 'finding' : 'findings'} above tolerance${notes ? ` · ${notes} rounding ${notes === 1 ? 'note' : 'notes'}` : ''}` : notes ? `No findings above tolerance · ${notes} rounding ${notes === 1 ? 'note' : 'notes'}` : 'No findings in the supported checks', `status${errors ? ' error' : ''}`));
    for (const f of findings) {
      const section = el('article', null, 'finding');
      section.append(el('div', `${f.severity === 'rounding note' ? 'ROUNDING NOTE' : 'FINDING'} · ${f.ruleId}`, 'rule'), el('h4', f.message), el('p', f.rule));
      const dl = el('dl', null, 'details');
      for (const [label,value] of [['Field',f.field],['Expected',displayValue(f.expected,f)],['Actual',displayValue(f.actual,f)]]) { dl.append(el('dt',label),el('dd',value)); }
      if (typeof f.difference === 'number' && Number.isFinite(f.difference) && typeof f.expected === 'number' && typeof f.actual === 'number') { dl.append(el('dt','Difference'),el('dd',displayValue(f.difference,f))); }
      section.append(dl);
      const urls = [...new Set((f.source || '').match(/https?:\/\/[^\s;]+/g) || [])];
      for (const [i,url] of urls.entries()) { const a=el('a', urls.length > 1 ? `Source ${i+1}` : 'Rule source'); a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; section.append(a,document.createTextNode('  ')); }
      output.append(section);
    }
    reportExport.hidden = false;
  } catch (error) {
    message(error instanceof SyntaxError ? `Invalid JSON: ${error.message}` : error.message);
  }
}

function invalidateResult() {
  if (currentRun) message('Check the invoice again to update the result.', false);
  currentRun = null;
  reportExport.hidden = true;
}

function selectSample(button) {
  for (const sample of sampleButtons) sample.setAttribute('aria-pressed', String(sample === button));
}

function resetContext() {
  expectedPos.value = '';
  sampleContext = false;
  contextBox.open = false;
}

function setFileStatus(text, reading = false) {
  fileStatus.textContent = text;
  checkButton.disabled = reading;
  download.disabled = reading;
}

function cancelFileRead() {
  inputVersion += 1;
  setFileStatus('');
}

input.addEventListener('input', () => {
  cancelFileRead();
  inputSource.textContent = 'Your pasted or edited JSON';
  selectSample(null);
  if (sampleContext) resetContext();
  invalidateResult();
});
expectedPos.addEventListener('input', () => {
  cancelFileRead();
  sampleContext = false;
  invalidateResult();
});
checkButton.addEventListener('click', () => {
  cancelFileRead();
  check();
});
document.querySelector('#clear').addEventListener('click', () => {
  cancelFileRead();
  input.value = '';
  inputSource.textContent = 'No invoice selected';
  selectSample(null);
  resetContext();
  invalidateResult();
  message('Paste or choose an invoice to start.', false);
  input.focus();
});
for (const button of sampleButtons) {
  button.addEventListener('click', () => {
    cancelFileRead();
    const name = button.dataset.sample;
    selectSample(button);
    inputSource.textContent = `Synthetic example: ${button.textContent.toLowerCase()}`;
    input.value = JSON.stringify(GSTProofSamples[name], null, 2);
    resetContext();
    if (name === 'place-of-supply') {
      expectedPos.value = '29';
      sampleContext = true;
      contextBox.open = true;
    }
    check();
  });
}
download.addEventListener('click', () => {
  if (!currentRun) return;
  const blob = new Blob([JSON.stringify(currentRun, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = el('a');
  link.href = url;
  link.download = 'run.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

async function readFile(file) {
  if (!file) return;
  const version = ++inputVersion;
  setFileStatus('Reading selected file…', true);
  let text;
  try {
    text = await file.text();
  } catch {
    if (version === inputVersion) setFileStatus('Could not read the selected file.');
    return;
  }
  if (version !== inputVersion) return;

  setFileStatus('');
  selectSample(null);
  resetContext();
  input.value = text;
  inputSource.textContent = 'Your selected file';
  check();
}
const fileInput = document.querySelector('#file');
document.querySelector('#choose-file').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  readFile(fileInput.files[0]);
  fileInput.value = '';
});
for (const type of ['dragenter', 'dragover']) input.addEventListener(type, (event) => {
  event.preventDefault();
  input.classList.add('drag');
});
for (const type of ['dragleave', 'drop']) input.addEventListener(type, (event) => {
  event.preventDefault();
  input.classList.remove('drag');
});
input.addEventListener('drop', (event) => readFile(event.dataTransfer.files[0]));

document.querySelector('[data-sample=twinntechies]').click();
