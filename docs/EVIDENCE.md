# GSTProof · Codex evidence pack

GSTProof helps developers catch discrepancies in Indian GST invoices before release. In a synthetic Rsam case, a ₹100 discount on a ₹1,000 item should reduce the taxable value to ₹900. With ₹162 GST, the sale total is ₹1,062. The billing code returned ₹1,080. GSTProof identified the field and expected value, and a regression test exercised the same input against pinned code. [Saved run](../runs/probe-exit/rsam/run.json) · [Before and after](../runs/fixes/README.md)

[Live demo](https://gstproof.smallsnipe8.chatgpt.site/) · [Reproduce locally](../README.md#try-it) · [Codex transcript excerpts](CODEX-TRANSCRIPT.md) · [November 23 product release](https://github.com/AshrafAhmed9/gstproof/commit/722ac46495ff3d6f94739897e823f3841e12e2f9)

## Eight lifecycle stages

| Stage | What Codex helped do | Evidence |
| --- | --- | --- |
| Understand | Probed unmodified billing implementations with synthetic invoices. Focused on discrepancies that affected billed money or supported invoice rules. | [Investigation prompt](CODEX-TRANSCRIPT.md#understand-the-failure) · [Pinned results](../runs/probe-exit/summary.md) |
| Plan | Set a Phase 1 checkpoint before building the browser demo or expanding target coverage. Specified clean and failing controls and required independent context for detecting a changed place of supply. | [Checkpoint prompt](CODEX-TRANSCRIPT.md#bound-the-first-implementation-pass) · [Rule coverage](../RULE_COVERAGE.md) |
| Build | Implemented a shared deterministic engine, a JSON CLI, target adapters and a browser build. Used separate Codex agents for the target work and the demo. | [Engine](../src/engine.js) · [CLI](../src/cli.js) · [Adapters](../adapters/) · [Browser build](../demo/build.cjs) |
| Test | Replayed three known discrepancies and one clean control. Added browser and Node parity, discount regressions, and focused target tests that ran red before local fixes and green after them. | [First checkpoint](CODEX-TRANSCRIPT.md#run-the-first-controlled-replays) · [Parity tests](../demo/parity.test.cjs) · [Fix verification](../runs/fixes/README.md) |
| Review | An independent Codex agent challenged zero-tax, export, and SEZ assumptions. A later target run exposed a false positive for valid line discounts. The original result and the corrected replay remain available. | [Review excerpt](CODEX-TRANSCRIPT.md#review-special-tax-cases-independently) · [Original control](../runs/targets/simple-line-discount-control.json) · [Corrected control](../runs/targets/simple-line-discount-after-fix.json) |
| Document | Wrote a quickstart with expected output, documented which fields and rules the checker covers, and recorded target versions and prerequisites. | [README](../README.md) · [Rule coverage](../RULE_COVERAGE.md) · [Target inventory](../runs/targets/INVENTORY.md) |
| Ship | Published the public repository and deployed the browser demo on ChatGPT Sites. Checked desktop and mobile with fresh Chrome profiles. On December 5, a fresh anonymous clone rebuilt successfully and passed all 40 tests. | [Release record](CODEX-TRANSCRIPT.md#publish-and-verify-the-release) · [Browser verification](CODEX-TRANSCRIPT.md#exercise-the-deployed-demo) |
| Automate | Added a CLI command that turns a saved finding into a runnable regression test. The test suite checks generated tests against both faulty and fixed adapter output. A GitHub Actions workflow runs the build and test suite on pull requests and pushes to main. | [Repro command](../README.md#what-the-checker-does) · [Generated-test checks](../tests/repro.test.js) · [GitHub Actions results](https://github.com/AshrafAhmed9/gstproof/actions/workflows/verify.yml) |

## Reproduce the result

Run `node --test tests/native-export-evidence.test.js` from a local checkout. The same synthetic inputs went through pinned upstream code and a patched local copy. The tests show where a total-only comparison misses a duplicate discount, where an independent state code exposes the wrong place of supply, and where the original clean export stays identical. [Recorded inputs and outcomes](../runs/fixes/README.md#replay-the-native-exports)

The live demo also accepts a place-of-supply code from the original transaction and downloads a run that the CLI can replay. The browser parity tests take a browser-generated run through the CLI and execute the resulting Node test. [Browser-to-CLI instructions](../README.md#try-it) · [Automated replay](../demo/parity.test.cjs)

The first browser-to-CLI test failed on macOS because a downloaded run could live under a symlinked directory. The generated test resolved its relative path from the physical directory while the generator had used the path as typed. The generator now resolves the run directory before calculating that path, and the same end-to-end test covers the fix.

## Codex capabilities and model choices

The original Codex session records the parent session settings and the sub-agent model requests. The [session records](CODEX-TRANSCRIPT.md#source-and-verification) identify which requests specified a reasoning effort.

| Model and recorded effort | Role | Why it fit |
| --- | --- | --- |
| `gpt-6.2-sol`, medium | Coordinated the build and reviewed conflicting target, rule, and release evidence. | The parent thread combined outputs across the lifecycle and made decisions that affected the released checker. |
| `gpt-6-luna`, low | Researched rule references, implemented the bounded first phase, and independently reran its checks. | The brief gave these agents fixed fixtures, expected results, and a clear stopping point. |
| `gpt-6.1-terra`, low on the initial probes | Exercised existing and newly selected billing targets. | The tasks called for inspecting pinned implementations and running explicit inputs against each. |
| `gpt-6.1-terra` and `gpt-6-luna`, effort unspecified in later requests | Terra took bounded target and browser work. Luna audited the release independently. | The work could proceed in parallel and be checked through reproducible outputs. |

Codex sub-agents let implementation and review proceed independently. Codex terminal runs exercised native code and repeated tests on clean Git checkouts. Codex used the Sites integration to publish the browser build. Invoice evaluation itself runs locally with deterministic rules.

## What the evidence covers

The independent target cases and expanded matrices used synthetic invoices. The four expanded matrices contained 1,840 cases and yielded no above-tolerance errors in their tested paths after checker corrections. The scope varies by target. The project did not submit invoices to an IRP or measure defect rates among billing app users. [Expanded results and scope](../README.md#expanded-synthetic-runs)
