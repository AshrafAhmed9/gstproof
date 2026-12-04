# GSTProof

A synthetic Rsam invoice for ₹1,000 with a ₹100 pre-supply discount and 18% GST totalled ₹1,080; GSTProof found that the expected total was ₹1,062. [Saved run](runs/probe-exit/rsam/run.json).

GSTProof checks supported e-invoice JSON and billing adapters, shows expected and actual values with rule sources, and can generate a test for a saved finding.

Run `node --test tests/native-export-evidence.test.js` to replay two real exporter failures and a clean control from saved synthetic JSON. [Before and after](runs/fixes/README.md#replay-the-native-exports) · [Codex evidence pack](docs/EVIDENCE.md)

## Try it

Open the [browser demo](https://gstproof.smallsnipe8.chatgpt.site/) to check JSON locally or try the synthetic samples. If you know the original place of supply, enter its code under **Supply known transaction context** and run the check again. **Download run JSON** saves the source invoice and findings on your device.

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

The command prints a concise summary and exits with status `1` because the sample contains errors. Add `--json` for the full machine-readable run; `--out <directory>` saves the same JSON and a Markdown report. Its `ValDtls.TotInvVal` is ₹1,062; the checker expects ₹962 under IRP rule 2189 because the invoice-level discount is also present. [Saved target run](runs/probe-exit/twinntechies-2189/run.json). The repeated-discount finding is a second description of the same inconsistency, not a second monetary loss.

For independently known transaction context, pass the original place of supply explicitly:

```sh
node src/cli.js check-json samples/place-of-supply.json --expected-pos 29
```

Without that context, the JSON alone cannot establish that an internally consistent place of supply was changed. `--expected-pos` accepts two-digit state and territory codes 01–38, 96 and 97.

## Examples from pinned targets

These are individual synthetic cases, not estimates of how often an app fails. The affected projects are small; the results do not establish their user counts or the prevalence of these errors.

| Target and case | Result | Evidence and status |
| --- | --- | --- |
| Rsam GST Billing, pre-supply discount | ₹1,080 total instead of ₹1,062; ₹18 difference. | [Saved run](runs/probe-exit/rsam/run.json); [local fix verified](runs/fixes/README.md). |
| @twin.techies/gst-invoice, repeated discount | `TotInvVal` ₹1,062 instead of ₹962 according to the exported fields and rule 2189; ₹100 difference. | [Saved run](runs/probe-exit/twinntechies-2189/run.json); [local fix verified](runs/fixes/README.md). |
| @twin.techies/gst-invoice, place of supply | Supplied context says state `29`; exported `BuyerDtls.Pos` says `27`. | [Saved run](runs/probe-exit/twinntechies-pos/run.json); [local fix verified](runs/fixes/README.md). |
| Free-GST-Billing-Software, sampled e-invoice | No findings in the sampled case. | [Saved run](runs/probe-exit/free-gst-clean/run.json). |
| India Compliance, generated e-invoice | No findings in the sampled case. The native generator ran with synthetic document data and mocked site services. | [Saved run](runs/targets/india-compliance/run.json). |
| Technodweep GST Invoice, calculation handler | No errors; rounding notes were reported in the sampled cases. | [Saved run](runs/targets/technodweep/run.json). |

Additional bounded runs, target versions, limitations and rounding notes are in the [target inventory](runs/targets/INVENTORY.md). A clean sample is not a guarantee for other invoices. GSTProof itself produced a false positive on a valid line discount; the [original](runs/targets/simple-line-discount-control.json) and [corrected rerun](runs/targets/simple-line-discount-after-fix.json) are retained.

## Expanded synthetic runs

These fixed matrices exercise pinned target code with synthetic inputs. Counts describe these cases only; they are not failure rates or portal-acceptance tests.

| Target | Cases and current checker result | Coverage and limits |
| --- | --- | --- |
| [Free-GST-Billing-Software](runs/expanded/free-gst/SUMMARY.md) | 320; 0 cases with errors, 50 with rounding notes | Native totals and e-invoice generation; inter- and intrastate, fixed pre-GST invoice discount, single and mixed rates, tax-inclusive and exclusive prices. No per-line or percentage discount, cess or portal call. |
| [India Compliance](runs/expanded/india-compliance/SUMMARY.md) | 320; 0 cases with errors or notes | Native generator exports synthetic, precomputed tax and net amounts across supply contexts and single or mixed rates. It does not test ERPNext discount calculation; site services were mocked. |
| [Technodweep GST Invoice](runs/expanded/technodweep/summary.md) | 600; 0 errors, 46 rounding notes | Native browser handler with a form shim, inter- and intrastate branches, and one to three lines. It has no native discount input or mixed-rate calculation in the tested path. |
| [Billy](runs/expanded/billy/summary.md) | 600; 0 errors, 177 rounding notes | Native calculations with zero or 10% discount, both supplied tax-head contexts and one to three lines. It has one invoice-wide rate; the adapter chooses tax heads, so mixed rates and independent place-of-supply selection are not tested. |

The expanded runs also include **injected** checker controls, separate from target results: altered line totals were detected in 600 of 600 cases for each of Billy and Technodweep; separate altered-total controls were detected for Free-GST and India Compliance. The [Billy baseline](runs/expanded/billy/baseline.json) preserves checker false positives caused by comparing rounded and unrounded amounts; the [corrected rerun](runs/expanded/billy/current.json) has none. A separate [native presentation check](runs/expanded/billy/presentation.json) found a ₹0.01 difference between Billy's displayed total and the sum of its displayed components in eight cases. These bounded results do not establish an overall defect rate.

## What the checker does

GSTProof does not contact an IRP or establish that a portal accepted or rejected an invoice. For a supported JSON file, GSTProof checks offline arithmetic and consistency rules and links findings to their sources. Some checks need context that cannot be inferred from the exported JSON, such as the intended place of supply. A result only covers the rules and fields listed in [rule coverage](RULE_COVERAGE.md); it is not tax advice or complete IRP validation.

The browser demo in `demo/` processes JSON locally. It includes a clean sample, the repeated-discount sample and a place-of-supply sample. The place-of-supply check uses an expected state supplied from the original transaction.

Adapters call pinned target code and translate its output for the checker. Their prerequisites and tested scope vary; see the [inventory](runs/targets/INVENTORY.md). To generate a test for an existing saved finding:

```sh
node src/cli.js repro runs/probe-exit/rsam --finding finding-00001
```

For an adapter-backed run, the generated test reruns the saved input through that adapter and fails while the selected finding remains. Set the adapter’s target-root environment variable to the pinned target checkout; when moving the test, set `GSTPROOF_ROOT` to this checker checkout. JSON-only runs produce a stored-input detection replay rather than a target-fix regression. Use synthetic invoices and review results with a qualified practitioner before using them for compliance decisions.

## Run the tests

```sh
node demo/build.cjs
node --test tests/*.test.js demo/parity.test.cjs
```

The focused target tests and before/after checker results are recorded in [fix verification](runs/fixes/README.md). The Rsam focused test went from one failure to two passes; the Twinntechies focused tests went from two failures to three passes, and its native suite passed 35 tests. These are local synthetic cases, not portal submissions.
