# GSTProof

Feed GSTProof an e-invoice file or connect an adapter to billing code. It checks supported GST rules, shows the field and expected and actual values, and can save a test that reruns a detected case.

GSTProof runs locally on synthetic inputs. It does not contact an IRP or establish that a portal accepted or rejected an invoice. See [rule coverage and limits](RULE_COVERAGE.md) before relying on a result.

## Try it

Open the [browser demo](https://gstproof.smallsnipe8.chatgpt.site/) to check JSON locally or try the synthetic samples. Invoice JSON stays in the browser.

From this project directory, with Node.js 22 or later:

```sh
node src/cli.js check-json samples/twinntechies.json
```

The command prints JSON findings and exits with status `1` because the sample contains errors. Its `ValDtls.TotInvVal` is ₹1,062; the checker expects ₹962 under IRP rule 2189 because the invoice-level discount is also present. [Saved target run](runs/probe-exit/twinntechies-2189/run.json). The repeated-discount finding is a second description of the same inconsistency, not a second monetary loss.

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

## What the checker does

For a supported JSON file, GSTProof checks offline arithmetic and consistency rules and links findings to their sources. Some checks need context that cannot be inferred from the exported JSON, such as the intended place of supply. A result only covers the rules and fields listed in [rule coverage](RULE_COVERAGE.md); it is not tax advice or complete IRP validation.

The browser demo in `demo/` processes JSON locally. It includes a clean sample, the repeated-discount sample and a place-of-supply sample. The place-of-supply check needs an independently supplied expected state; the exported JSON alone cannot establish that intent. The public demo runs the checker in the browser; an internally consistent change to place of supply requires independent transaction context to detect.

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
