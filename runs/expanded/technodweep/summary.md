# Technodweep GST Invoice native calculation expansion

Pinned upstream commit `dcce9b6075e1e4d1fce373af0198ecbdecaeb3e6`; synthetic data only. Reproduce from the GSTProof root with Node 22 and a clean checkout at that commit:

```sh
GSTPROOF_TECH_ROOT=/path/to/gst-invoice node scripts/run-expanded-node.js technodweep replay
```

600 cases: two supply contexts, five invoice-wide rates (0, 5, 12, 18, 28%), one to three synthetic line totals, and twenty deterministic amount combinations per cell. The unmodified browser `#td_calculate` handler runs in a minimal jQuery form/event shim. State ID 12 selects CGST/SGST; another ID selects IGST. The shim supplies state and rates, and calculates line totals as form inputs. This tests the handler's branch, not independent place-of-supply determination, the full PHP application, an exporter, or a portal.

The handler has no discount input and uses one invoice-wide tax setting. Discount and mixed-rate invoices are **not covered**. It returns invoice totals, so the adapter presents a single aggregate line; taxable and line total are adapter-derived representations, not native exported lines. `baseline.json` and `current.json` preserve cases with findings, counts, and a SHA-256 of the complete deterministic case array serialized by `JSON.stringify`; the compact artifacts omit clean inputs. The runner regenerates all cases in memory.

GSTProof returned zero errors and 46 rounding notes across 600 cases. A deliberate ₹100 mutation of the aggregate line total was detected in all 600 checker positive controls; those mutations were not target results. This bounded sample does not establish overall correctness.

The form `views/invoice-order/_form.php` lines 103–113 supplies one set of invoice-level tax settings, and `web/js/site.js` lines 44–70 sums all line totals before applying that set. No independent mixed-rate calculation was found in these paths.

Replay output is written once under ignored `.local/expanded/`; existing files are not overwritten. Remove or rename a previous local replay before running the same command again. Committed results remain unchanged.
