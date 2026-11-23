# Target expansion evidence

Snapshot: 2026-11-23. GitHub star counts are discovery signals, not proof of active use; measured npm download counts appear below. Only synthetic invoices were used; no portal request was made. Existing three baseline targets and their exact runs are in `../probe-exit/summary.md`. The five additional checked targets below make eight independent targets in total. These bounded samples do not establish overall correctness.

| Project (primary source) | Pinned commit | License | Stars at snapshot | Status |
| --- | --- | --- | ---: | --- |
| [Simple Invoicing](https://github.com/nikhilb2/simple-invoicing-free-gst-billing-software) | `b5e4a88d9cd91721d6190cef2180848a2b530a6f` | MIT | 26 | 20 generated, no-discount cases: 0 findings, 0 notes. Native Python line calculation and tax-splitting functions ran; adapter assembles their results into GSTProof's format. This is not an e-invoice exporter test. See `simple-invoicing/run.json`. |
| [india-invoice-utils](https://github.com/nirupampal/india-invoice-utils) | `68c1fc07db133d87e024a86f20674a924bdf4153` | MIT | 0 | 20 no-discount cases after checker correction: 0 errors, 2 rounding notes. Initial run classified a 1-paisa split as an error; the original and corrected runs are retained. Native TypeScript calculator bundled locally and executed; see `india-invoice-utils-after-fix/run.json`. |
| [India Compliance](https://github.com/resilient-tech/india-compliance) | `2a5530bf542a2c321e56f87a9517235b2fa410c6` | GPL-3.0 | 286 | One synthetic intrastate invoice: native `EInvoiceData.get_data()` output checked, 0 errors and 0 notes. Frappe and ERPNext imports are real; site persistence and a few services were mocked. This is generator evidence, not an ERPNext deployment test. |
| [GST Invoice](https://github.com/technodweep/gst-invoice) | `dcce9b6075e1e4d1fce373af0198ecbdecaeb3e6` | MIT | 65 | 20 single-line, no-discount Maharashtra cases: 0 errors and 2 rounding notes. The unmodified browser calculation handler ran with a minimal jQuery form/event shim; rates and line totals are synthetic form inputs. This is not a full PHP application or e-invoice test. See `technodweep/run.json`. |
| [Billy](https://github.com/vedantlavale/billy) | `2ea6f2780219aae71f30521e9ecf6ae1356ebb8d` | MIT | 16 | 20 single-line, no-discount cases: 0 errors and 0 notes. The target TypeScript calculation functions ran after Node stripped types; the adapter supplies tax-head options and maps computed totals. This is not a full UI or e-invoice test. See `billy/run.json`. |
| [Invoiso](https://github.com/Anooppandikashala/invoiso) | `02cc1df8b09e45b71854203ff2ca50e62330ac7f` | MIT | 62 | Blocked: Flutter/Dart runtime unavailable. No output checked. |
| [gst-invoice](https://github.com/prithwirajbose/gst-invoice) | `82533e5046fc2c79f5246f550c8fe1dea884dfbd` | GPL-3.0 | 17 | Blocked: PHP/MySQL runtime unavailable. No output checked. |

Metadata is from the linked repositories and their GitHub API repository records (`https://api.github.com/repos/OWNER/REPO`). Checkouts were cloned at the stated commits. Counts change over time.

## Reproduce the additional target

Use Node 22 or later and a local Python environment. Clone the repository above, check out the exact commit, and set `GSTPROOF_SIMPLE_ROOT` to that checkout. The adapter rejects a different commit or modified tracked files. In a disposable virtual environment install the upstream packages needed for this import: `fastapi==0.115.0 sqlalchemy==2.0.35 pydantic-settings==2.5.2 python-jose email-validator python-multipart psycopg2-binary passlib bcrypt==3.2.2 httpx authlib posthog segno`. Set `GSTPROOF_SIMPLE_PYTHON` to its Python executable, then run:

```sh
node src/cli.js check --adapter adapters/simple-invoicing.js --cases 20 --seed 1 --out runs/targets/simple-invoicing
```

These cases deliberately set line and invoice discounts to zero. `simple-line-discount-control.json` separately preserves the initial valid line-discount case: upstream calculation makes ₹1,139 gross minus ₹47 line discount equal ₹1,092 taxable; GSTProof reported ₹1,139 expected. The adapter's `totals.discount` is the separate invoice-level discount, zero in this case. The target's `calculate_totals` applies line discount before tax; its `apply_discount_and_round_off` handles a separate document discount later. This was a checker false positive, not an upstream finding. The exact native target case was rerun after the checker correction with zero findings; see `simple-line-discount-after-fix.json`. The broad adapter run does not test document discounts or e-invoice exports.

India Compliance initially failed to import without Frappe; the following section records the later scoped generator run.

## Additional calculation runs

For each pinned, clean checkout, set `GSTPROOF_TECH_ROOT` or `GSTPROOF_BILLY_ROOT` to its checkout path, respectively, and run:

```sh
node src/cli.js check --adapter adapters/technodweep.js --cases 20 --seed 1 --out runs/targets/technodweep
node src/cli.js check --adapter adapters/billy.js --cases 20 --seed 1 --out runs/targets/billy
```

Both adapters constrain cases to one line and zero discount. Technodweep's handler assumes Maharashtra for state ID 12 (the repository's SQL seed maps ID 12 to Maharashtra); its input tax rates are supplied explicitly. Billy exposes tax-head options rather than deriving them from a state; the adapter selects them based on the synthetic supply context, so the result does not independently test place-of-supply selection. GSTProof's generated expected POS was aligned with the supplied POS for this scope; an earlier mismatch was a harness error, not a target finding.

Docker daemon was available (29.7.2, Linux/aarch64; host arm64), but `docker images` listed no Frappe/ERPNext image. The native generator was subsequently run without Docker using real framework imports and synthetic offline record seams below.

Registry evidence: [npm downloads API for india-invoice-utils](https://api.npmjs.org/downloads/point/last-month/india-invoice-utils) returned 534 downloads for 2026-10-24 through 2026-11-22. [npm downloads API for @twin.techies/gst-invoice](https://api.npmjs.org/downloads/point/last-month/%40twin.techies%2Fgst-invoice) returned 54 for the same interval. These counts are downloads, not unique users. Other listed projects are applications, and no corresponding npm package was identified; npm downloads are not applicable to this inventory.

For india-invoice-utils set `GSTPROOF_UTILS_ROOT` to its pinned clean checkout, and run `node src/cli.js check --adapter adapters/india-invoice-utils.js --cases 20 --seed 1 --out runs/targets/india-invoice-utils`. The adapter builds the upstream TypeScript with `npx esbuild@0.25.12` in a disposable directory; it requires npm registry access on a first uncached run. The target calculation is exercised without a deployed app or e-invoice exporter, with tax-head choice supplied from the synthetic place-of-supply context.

## India Compliance generator

`adapters/india-compliance.py` calls the unmodified `EInvoiceData.get_data()` with an in-memory synthetic Sales Invoice whose tax amounts are supplied as ERPNext document fields. It uses the actual shared transaction calculation/export methods and real Frappe rounding. It mocks cached GST settings and addresses, applicability-date lookup, e-waybill threshold lookup, translation, system settings and date formatting. No mocked portal call occurs. The output, normalized result and exact findings are in `india-compliance/run.json`. The single clean case says nothing about other invoices, live ERPNext behavior, or portal acceptance.

For reproduction use Python 3.14, a disposable virtual environment and `pip install -r runs/targets/india-compliance/requirements-tested.txt`. Clone exact commits for [Frappe](https://github.com/frappe/frappe/commit/2a8ec080d4392fd0a032af4452e7f9373ffbb58c) `2a8ec080d4392fd0a032af4452e7f9373ffbb58c`, [ERPNext](https://github.com/frappe/erpnext/commit/2a98abcac708a9f782abd8f10c46e3bc5c12e623) `2a98abcac708a9f782abd8f10c46e3bc5c12e623`, and India Compliance as above. Set `GSTPROOF_FRAPPE_ROOT`, `GSTPROOF_ERPNEXT_ROOT`, `GSTPROOF_IC_ROOT` to those clean checkouts and `GSTPROOF_IC_PYTHON` to the virtual environment's Python, then run `node scripts/run-india-compliance.js`. The runner checks all three commit IDs and tracked-file cleanliness. The tested environment was Python 3.14 on macOS arm64; pip's full tested set is recorded, though some packages are not needed for this one import.

The initial import failed on `frappe`; adding a pinned Frappe checkout reached missing `werkzeug`, `orjson`, `nh3`, then missing `erpnext`. Adding pinned ERPNext reached missing `sqlglot`, an incompatible `rq` (fixed with Frappe's pinned `rq==2.6.1`), then `tenacity` and `chardet`. Installing those import dependencies enabled the real class import. Frappe's project metadata requires Frappe 17 development for the pinned India Compliance checkout.
