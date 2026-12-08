# GSTProof · Codex evidence pack

GSTProof helps developers catch inconsistent totals in Indian GST e-invoice JSON. The demo opens with a synthetic export that reports ₹1,062 and repeats a ₹100 line discount in the header. The exported fields reconcile to ₹962 under IRP rule 2189. The pinned exporter test and its clean control show what changes when the duplicate discount is removed. [Try the demo](https://gstproof.smallsnipe8.chatgpt.site/) · [Saved run](../runs/probe-exit/twinntechies-2189/run.json) · [Before and after](../runs/fixes/README.md#replay-the-native-exports)

[Reproduce locally](../README.md#try-it) · [Codex transcript excerpts](CODEX-TRANSCRIPT.md)

## Eight lifecycle stages

| Stage | What Codex helped do | Evidence |
| --- | --- | --- |
| Understand | Probed unmodified billing implementations with synthetic invoices. Focused on discrepancies that affected billed money or supported invoice rules. | [Investigation prompt](CODEX-TRANSCRIPT.md#understand-the-failure) · [Pinned results](../runs/probe-exit/summary.md) |
| Plan | Set a Phase 1 checkpoint before building the browser demo or expanding target coverage. Specified clean and failing controls and required independent context for detecting a changed place of supply. | [Checkpoint prompt](CODEX-TRANSCRIPT.md#bound-the-first-implementation-pass) · [Rule coverage](../RULE_COVERAGE.md) |
| Build | Implemented a shared deterministic engine, a JSON CLI, target adapters and a browser build. Used separate Codex agents for the target work and the demo. | [Engine](../src/engine.js) · [CLI](../src/cli.js) · [Adapters](../adapters/) · [Browser build](../demo/build.cjs) |
| Test | Replayed three known discrepancies and one clean control. Added browser and Node parity, discount regressions, and focused target tests that ran red before local fixes and green after them. | [First checkpoint](CODEX-TRANSCRIPT.md#run-the-first-controlled-replays) · [Parity tests](../demo/parity.test.cjs) · [Fix verification](../runs/fixes/README.md) |
| Review | An independent Codex agent challenged zero-tax, export, and SEZ assumptions. A later target run exposed a false positive for valid line discounts. The original result and the corrected replay remain available. | [Review excerpt](CODEX-TRANSCRIPT.md#review-special-tax-cases-independently) · [Original control](../runs/targets/simple-line-discount-control.json) · [Corrected control](../runs/targets/simple-line-discount-after-fix.json) |
| Document | Wrote a quickstart with expected output, documented which fields and rules the checker covers, and recorded target versions and prerequisites. | [README](../README.md) · [Rule coverage](../RULE_COVERAGE.md) · [Target inventory](../runs/targets/INVENTORY.md) |
| Ship | Published the public repository and deployed the browser demo on ChatGPT Sites. Checked desktop and mobile with fresh Chrome profiles. GitHub Actions passed all 46 tests for the December 5 release with browser-to-CLI replay. | [Release record](CODEX-TRANSCRIPT.md#publish-and-verify-the-release) · [Browser verification](CODEX-TRANSCRIPT.md#exercise-the-deployed-demo) · [46-test release check](https://github.com/AshrafAhmed9/gstproof/actions/runs/47404259252) |
| Automate | Added a CLI command that turns a saved finding into a runnable regression test. The test suite checks generated tests against both faulty and fixed adapter output. GitHub Actions runs the build and tests. A second workflow reruns the pinned exporter and the three saved checks on relevant pull requests, with an opt-in Codex review and comment. | [Repro command](../README.md#what-the-checker-does) · [Generated-test checks](../tests/repro.test.js) · [Build and test results](https://github.com/AshrafAhmed9/gstproof/actions/workflows/verify.yml) · [Pinned replay run](https://github.com/AshrafAhmed9/gstproof/actions/runs/48035816056) |

## Reproduce the result

Run `node --test tests/native-export-evidence.test.js` from a local checkout. The same synthetic inputs went through pinned upstream code and a patched local copy. The tests show where a total-only comparison misses a duplicate discount, where an independent state code exposes the wrong place of supply, and where the original clean export stays identical. [Recorded inputs and outcomes](../runs/fixes/README.md#replay-the-native-exports)

The live demo also accepts a place-of-supply code from the original transaction and downloads a run that the CLI can replay. The browser parity tests take a browser-generated run through the CLI and execute the resulting Node test. [Browser-to-CLI instructions](../README.md#try-it) · [Automated replay](../demo/parity.test.cjs)

The first browser-to-CLI test failed on macOS because a downloaded run could live under a symlinked directory. The generated test resolved its relative path from the physical directory while the generator had used the path as typed. The generator now resolves the run directory before calculating that path, and the same end-to-end test covers the fix.

The [upstream pull request](https://github.com/twinntechies/gst-invoice/pull/1) proposes only the line-discount fix and adds a regression to the package’s own Bun suite. It reproduced ₹962 versus ₹1,062 at the upstream tip. After the fix, all 33 upstream tests and the package build passed. Maintainer review was pending on December 8.

The [pull request workflow](https://github.com/AshrafAhmed9/gstproof/pull/2) exercised the pinned exporter and three saved checks in GitHub Actions. Hosted Codex review is opt-in and remains disabled pending API credential configuration. The December review results below came from the local CLI.

## Codex capabilities and model choices

The original Codex session records the parent session settings and the sub-agent model requests. The [session records](CODEX-TRANSCRIPT.md#source-and-verification) identify which requests specified a reasoning effort.

| Model and recorded effort | Role | Why it fit |
| --- | --- | --- |
| `gpt-6.2-sol`, medium | Coordinated the build and reviewed conflicting target, rule, and release evidence. | The parent thread combined outputs across the lifecycle and made decisions that affected the released checker. |
| `gpt-6-luna`, low | Researched rule references, implemented the bounded first phase, and independently reran its checks. | The brief gave these agents fixed fixtures, expected results, and a clear stopping point. |
| `gpt-6.1-terra`, low on the initial probes | Exercised existing and newly selected billing targets. | The tasks called for inspecting pinned implementations and running explicit inputs against each. |
| `gpt-6.1-terra` and `gpt-6-luna`, effort unspecified in later requests | Terra took bounded target and browser work. Luna audited the release independently. | The work could proceed in parallel and be checked through reproducible outputs. |

Codex sub-agents let implementation and review proceed independently. Codex terminal runs exercised native code and repeated tests on clean Git checkouts. Codex used the Sites integration to publish the browser build. Invoice evaluation itself runs locally with deterministic rules. The December PRs record actual effort choices and a same-diff comparison at low and high effort. [December reviews](CODEX-TRANSCRIPT.md#december-8-pull-request-reviews)

## What the evidence covers

The independent target cases and expanded matrices used synthetic invoices. The four expanded matrices contained 1,840 cases and yielded no above-tolerance errors in their tested paths after checker corrections. The scope varies by target. [Expanded results](../README.md#expanded-synthetic-runs) · [Checker limits](../README.md#what-this-doesnt-check)
