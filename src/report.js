'use strict';

function asJson(run) {
  return JSON.stringify(run, null, 2) + '\n';
}

function asMarkdown(run) {
  const lines = [
    `# GSTProof run: ${run.adapter || 'e-invoice JSON'}`,
    '',
    `- Cases: ${run.cases.length}`,
    `- Findings above tolerance: ${run.summary.errors}`,
    `- Rounding notes: ${run.summary.roundingNotes}`,
    `- Clean cases: ${run.summary.cleanCases}`,
    run.seed == null ? null : `- Seed: ${run.seed}`,
    run.pin ? `- Target commit: \`${run.pin}\`` : null,
    '',
    '| Case | Rule | Field | Expected | Actual | Difference | Severity |',
    '| --- | --- | --- | ---: | ---: | ---: | --- |',
  ].filter((line) => line !== null);
  for (const row of run.cases) {
    for (const finding of row.findings) {
      lines.push(`| ${escapeCell(row.caseId)} | ${escapeCell(finding.ruleId)} | ${escapeCell(finding.field)} | ${escapeCell(finding.expected)} | ${escapeCell(finding.actual)} | ${escapeCell(finding.difference)} | ${escapeCell(finding.severity)} |`);
    }
  }
  if (run.summary.errors === 0 && run.summary.roundingNotes === 0) lines.push('| — | — | — | — | — | — | no findings |');
  lines.push('', '## Rule sources', '');
  const sources = new Map();
  for (const row of run.cases) for (const finding of row.findings) sources.set(finding.source, finding.rule);
  for (const [source, rule] of sources) lines.push(`- ${rule} ([source](${source}))`);
  lines.push('');
  return lines.join('\n');
}

function asHtml(run) {
  const rows = [];
  for (const row of run.cases) {
    for (const finding of row.findings) {
      rows.push(`<tr><td>${html(row.caseId)}</td><td>${html(finding.ruleId)}</td><td>${html(finding.field)}</td><td>${html(finding.expected)}</td><td>${html(finding.actual)}</td><td>${html(finding.difference)}</td><td>${html(finding.severity)}</td><td><a href="${html(finding.source)}">source</a></td></tr>`);
    }
  }
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>GSTProof report</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:1200px;margin:2rem auto;padding:0 1rem;color:#17212b}table{border-collapse:collapse;width:100%}th,td{padding:.55rem .7rem;border-bottom:1px solid #ccd3d9;text-align:left;vertical-align:top}th{background:#f2f5f7}code{font-size:.9em}</style>
<h1>GSTProof report</h1><p>${html(run.adapter || 'e-invoice JSON')} · ${run.cases.length} cases · ${run.summary.errors} findings above tolerance · ${run.summary.roundingNotes} rounding notes</p>
<table><thead><tr><th>Case</th><th>Rule</th><th>Field</th><th>Expected</th><th>Actual</th><th>Difference</th><th>Severity</th><th>Source</th></tr></thead><tbody>${rows.join('\n') || '<tr><td colspan="8">No findings</td></tr>'}</tbody></table>
</html>\n`;
}

function escapeCell(value) {
  return String(value ?? '').replaceAll('|', '\\|').replaceAll('\n', ' ');
}

function html(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

module.exports = { asJson, asMarkdown, asHtml };
