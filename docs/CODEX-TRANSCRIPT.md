# GSTProof Codex transcript excerpts

Selected chat messages from the November 22–23, 2026 GSTProof build in Codex. Record numbers and timestamps refer to the archived session. The extracts omit unrelated messages and tool logs. The first extract is shortened and its pasted Markdown escapes are normalized. A private file path is redacted in the second extract.

## Understand the failure

User · 22 Nov 2026, 21:39 IST · record 2530

> Extended billing probe, $0, no product code, one day. Same repos plus 2 to 3 more JS/TS
> Indian billing apps outside the Free-GST lineage. Run them unmodified.
>
> Test the cases where real money goes wrong, not just rounding:
> - Tax-inclusive (MRP) prices, back-calculating taxable value and GST.
> - Invoice-level discounts spread across items with different GST rates.

## Bound the first implementation pass

User · 22 Nov 2026, 22:31 IST · record 2694

> Read [private brief path omitted] in full, copy it into this repo's gitignored .local/, and follow it. Do Phase 1 only, then stop and send me the exit-check results.

## Review special tax cases independently

Assistant · 22 Nov 2026, 22:48 IST · record 2887

> The independent review found two important edge cases: a fully discounted line can correctly have zero tax, and some export and SEZ supplies follow different tax-head rules. The implementation agent is addressing those before the exit run. The signed round-off formula was also confirmed against the detailed IRP guidance.

## Run the first controlled replays

Assistant · 22 Nov 2026, 23:00 IST · record 3040

> The first full suite passed 19 tests, and the four pinned replays produced the expected results: ₹18 for Rsam, ₹100 under IRP rule 2189, the place-of-supply export mismatch, and zero findings for the clean Free-GST control. The independent agent is rerunning those checks while the implementation agent runs the seeded CLI batches.

## Catch a checker false positive

Assistant · 23 Nov 2026, 11:32 IST · record 3317

> A new target exposed a false positive on a correctly applied line discount. We’ve saved the exact case for regression testing. The browser demo also matches the CLI on all three samples, and I’ve registered an isolated ChatGPT Site for deployment.

## Publish and verify the release

Codex release agent · 23 Nov 2026, 18:18 IST · record 4545

> Pushed the approved commit `722ac46495ff3d6f94739897e823f3841e12e2f9` to [public main](https://github.com/AshrafAhmed9/gstproof) as a fast-forward.

## Exercise the deployed demo

Codex release agent · 23 Nov 2026, 18:19 IST · record 4582

> The v3 live check passed. GitHub `main` is `722ac464…`; the served engine returns HTTP 200 and its SHA-256 matches the expected value and local build. In fresh Chrome profiles, desktop and mobile both open directly to the synthetic ₹100 discount example with the expected ₹962 vs ₹1,062 finding.
>
> All three sample assets and official source links returned HTTP 200. The samples produced the expected results, and replacing the POS sample with the clean sample cleared its context. Sample clicks fetched same-origin JSON files by GET; I observed no invoice upload or POST.

## Source and verification

Codex chat title is **Review Build with Codex contest**. The full session is archived privately. The [evidence pack](EVIDENCE.md) links these excerpts to the source, fixtures, tests, and published release.

The original session header records the client as `codex_vscode` and the model provider as `openai`. The recorded Codex release actions match both public Git commits. Record 4014 identifies the [initial release](https://github.com/AshrafAhmed9/gstproof/commit/2be87cbe8c17af4baef81c508fe6e89de60d0936), and record 4545 identifies the [updated release](https://github.com/AshrafAhmed9/gstproof/commit/722ac46495ff3d6f94739897e823f3841e12e2f9).

The session also records these model and reasoning-effort settings.

| Session record | Codex operation | Model | Reasoning effort |
| --- | --- | --- | --- |
| 2535, 2541 | Delegate probes across pinned billing targets | `gpt-6.1-terra` | Low |
| 2547 | Delegate IRP reference research | `gpt-6-luna` | Low |
| 2693 | Set the parent turn context for the build | `gpt-6.2-sol` | Medium |
| 2698, 2728 | Delegate Phase 1 implementation and independent review | `gpt-6-luna` | Low |
| 3219, 3225 | Delegate target expansion and the browser demo | `gpt-6.1-terra` | Unspecified in the request |
| 3706 | Delegate the release audit | `gpt-6-luna` | Unspecified in the request |


## December 8 pull request reviews

These reviews ran through the authenticated Codex CLI with a read-only sandbox. The effort column records the setting supplied when each review started.

| Change | Model | Effort | Reason and observed result |
| --- | --- | --- | --- |
| [Quickstart and evidence opening](https://github.com/AshrafAhmed9/gstproof/pull/1) | `gpt-6.2-sol` | Low | Checked numbers and citations against fixed artifacts. The review flagged that the November transcript could not support the December test count. The PR now attributes the 46 tests to the December CI log. |
| [Pinned replay and review workflow](https://github.com/AshrafAhmed9/gstproof/pull/2) | `gpt-6.2-sol` | Medium | Needed to trace the trigger, checkout, replay, and posting across jobs. The review identified uncovered changes to the checker and fixture inputs, and a mismatch between the trigger paths and the diff shown to Codex. The follow-up commit addresses both. |
| [Upstream exporter patch](https://github.com/twinntechies/gst-invoice/pull/1) | `gpt-6.2-sol` | Low | Tested whether low effort was enough for a one-line serialization fix with a focused regression. This run reported no concrete correctness findings. |
| [Same upstream exporter patch](https://github.com/twinntechies/gst-invoice/pull/1) | `gpt-6.2-sol` | High | Repeated the same read-only prompt on the same diff to see whether more effort surfaced an edge case. This run also reported no concrete correctness findings. |
| [Evidence follow-up](https://github.com/AshrafAhmed9/gstproof/pull/3) | `gpt-6.2-sol` | Low | Checked attribution against known run results. The review flagged that the evidence should state directly which workflow steps ran. The evidence pack now records the hosted step as skipped. |
| [Mobile opening](https://github.com/AshrafAhmed9/gstproof/pull/4) | `gpt-6.2-sol` | Low | Checked the new copy against one fixed sample and a pinned report. The review reproduced ₹1,062 reported and ₹962 calculated, and found the matching report at the linked commit. |
| [Browser redesign](https://github.com/AshrafAhmed9/gstproof/pull/5) | `gpt-6.2-sol` | Low | Reviewed a bounded interface diff for wording and state handling. The follow-up distinguishes a suspected duplicate discount, retains the previous result on file-read failure, and checks that an older read cannot overwrite another sample. |

The two upstream runs are one comparison on one patch. The regression provided the stronger check. It reconciled the original export to ₹962 against its reported ₹1,062, then passed with the line discount counted once. The unchanged no-discount case passed in both runs of the focused test.
