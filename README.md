# GSTProof

GSTProof helps developers of Indian billing software catch inconsistent GST amounts in e-invoice JSON before release. It shows the affected field, the expected and actual values, and the source for each check.

The [browser demo](https://gstproof.smallsnipe8.chatgpt.site/) opens with a synthetic invoice that records a ₹100 line discount again in the invoice header. The export reports ₹1,062, while its own fields reconcile to ₹962 under IRP rule 2189. [Saved run](runs/probe-exit/twinntechies-2189/run.json)

[Codex evidence pack](docs/EVIDENCE.md)

## Try it

The browser demo checks JSON locally and includes a clean sample, the repeated-discount sample, and a place-of-supply sample. If you know the original place of supply, enter its code under **Supply known transaction context** and run the check again. **Download run JSON** saves the source invoice and findings on your device.

To turn a browser finding into a reproducible check, put the download in a directory as `run.json` and pass the finding ID from that file:

```sh
node src/cli.js repro /path/to/run-directory --finding finding-00001
node --test /path/to/run-directory/repro/finding-00001.test.cjs
```

This replays detection on the saved input. Use the built-in samples when sharing a run publicly.

From this project directory, with Node.js 20 or later for `check-json` (use Node.js 22 or later for the full adapter suite):

```sh
node src/cli.js check-json samples/twinntechies.json
```

The command prints a concise summary and exits with status `1` because the sample contains errors. Add `--json` for the full machine-readable run; `--out <directory>` saves the same JSON and a Markdown report. The output shows the total mismatch and the repeated discount as two findings for the same ₹100 discrepancy.

For independently known transaction context, pass the original place of supply explicitly:

```sh
node src/cli.js check-json samples/place-of-supply.json --expected-pos 29
```

`--expected-pos` accepts two-digit state and territory codes 01–38, 96 and 97.

## Examples from pinned targets

| Target and case | Result | Evidence and status |
| --- | --- | --- |
| Rsam GST Billing, pre-supply discount | ₹1,080 total instead of ₹1,062; ₹18 difference. | [Saved run](runs/probe-exit/rsam/run.json); [local fix verified](runs/fixes/README.md). |
| @twin.techies/gst-invoice, repeated discount | `TotInvVal` ₹1,062 instead of ₹962 according to the exported fields and rule 2189; ₹100 difference. | [Saved run](runs/probe-exit/twinntechies-2189/run.json); [local fix verified](runs/fixes/README.md). |
| @twin.techies/gst-invoice, place of supply | Supplied context says state `29`; exported `BuyerDtls.Pos` says `27`. | [Saved run](runs/probe-exit/twinntechies-pos/run.json); [local fix verified](runs/fixes/README.md). |
| Free-GST-Billing-Software, sampled e-invoice | No findings in the sampled case. | [Saved run](runs/probe-exit/free-gst-clean/run.json). |
| India Compliance, generated e-invoice | No findings in the sampled case. The native generator ran with synthetic document data and mocked site services. | [Saved run](runs/targets/india-compliance/run.json). |
| Technodweep GST Invoice, calculation handler | No errors; rounding notes were reported in the sampled cases. | [Saved run](runs/targets/technodweep/run.json). |

Additional bounded runs, target versions, limitations and rounding notes are in the [target inventory](runs/targets/INVENTORY.md). GSTProof itself produced a false positive on a valid line discount; the [original](runs/targets/simple-line-discount-control.json) and [corrected rerun](runs/targets/simple-line-discount-after-fix.json) are retained.

## Expanded synthetic runs

These four fixed matrices exercise pinned target code across 1,840 synthetic cases.

| Target | Cases and current checker result | Coverage and limits |
| --- | --- | --- |
| [Free-GST-Billing-Software](runs/expanded/free-gst/SUMMARY.md) | 320; 0 cases with errors, 50 with rounding notes | Native totals and e-invoice generation; inter- and intrastate, fixed pre-GST invoice discount, single and mixed rates, tax-inclusive and exclusive prices. No per-line or percentage discount, cess or portal call. |
| [India Compliance](runs/expanded/india-compliance/SUMMARY.md) | 320; 0 cases with errors or notes | Native generator exports synthetic, precomputed tax and net amounts across supply contexts and single or mixed rates. It does not test ERPNext discount calculation; site services were mocked. |
| [Technodweep GST Invoice](runs/expanded/technodweep/summary.md) | 600; 0 errors, 46 rounding notes | Native browser handler with a form shim, inter- and intrastate branches, and one to three lines. It has no native discount input or mixed-rate calculation in the tested path. |
| [Billy](runs/expanded/billy/summary.md) | 600; 0 errors, 177 rounding notes | Native calculations with zero or 10% discount, both supplied tax-head contexts and one to three lines. It has one invoice-wide rate; the adapter chooses tax heads, so mixed rates and independent place-of-supply selection are not tested. |

The expanded runs also include **injected** checker controls, separate from target results: altered line totals were detected in 600 of 600 cases for each of Billy and Technodweep; separate altered-total controls were detected for Free-GST and India Compliance. The [Billy baseline](runs/expanded/billy/baseline.json) preserves checker false positives caused by comparing rounded and unrounded amounts; the [corrected rerun](runs/expanded/billy/current.json) has none. A separate [native presentation check](runs/expanded/billy/presentation.json) found a ₹0.01 difference between Billy's displayed total and the sum of its displayed components in eight cases.

## What the checker does

Adapters call pinned target code and translate its output for the checker. Their prerequisites and tested scope vary; see the [inventory](runs/targets/INVENTORY.md). To generate a test for an existing saved finding:

```sh
node src/cli.js repro runs/probe-exit/rsam --finding finding-00001
```

For an adapter-backed run, the generated test reruns the saved input through that adapter and fails while the selected finding remains. Set the adapter’s target-root environment variable to the pinned target checkout; when moving the test, set `GSTPROOF_ROOT` to this checker checkout. JSON-only runs produce a stored-input detection replay rather than a target-fix regression.

## Run the tests

```sh
node demo/build.cjs
node --test tests/*.test.js demo/parity.test.cjs
```

The focused target tests and before/after checker results are recorded in [fix verification](runs/fixes/README.md). The Rsam focused test went from one failure to two passes; the Twinntechies focused tests went from two failures to three passes, and its native suite passed 35 tests.


## What this doesn't check

- GSTProof checks the arithmetic and consistency rules in the [coverage table](RULE_COVERAGE.md). It does not contact an IRP, verify portal acceptance or rejection, or provide full IRP validation or tax advice.
- An internally consistent place of supply can still be wrong. Checking it against the original transaction requires an independently known state code.
- The target results cover synthetic inputs and pinned paths. A clean sample does not establish that other invoices will pass. The results do not estimate project usage, defect prevalence, or portal outcomes. Each target's coverage is listed above and in the [inventory](runs/targets/INVENTORY.md).
- Use synthetic invoices for shared runs. Review findings with a qualified GST practitioner before relying on them for compliance decisions.
