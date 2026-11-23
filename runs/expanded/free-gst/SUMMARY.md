# Expanded Free-GST run

Pinned `a550d9ee6c4c9618833e091d08d048066bafb30c`; target tracked files unmodified. The target's `computeInvoiceTotals` and `buildEInvoice` ran for every case. No portal was called. Synthetic supplier and buyer GSTINs have target-generated checksums and are not customer records.

The fixed matrix is 2 supply locations (Maharashtra→Maharashtra and Maharashtra→Delhi) × 2 pre-GST fixed invoice discounts (₹0 and ₹25) × 2 rate patterns (one 5% line or 5% and 18% lines) × 2 price modes (tax-exclusive and tax-inclusive) × 20 distinct price pairs: **320 completed, 0 failed, 0 cases with errors, 50 cases with rounding notes**. All 16 combinations have 20 cases; see `matrix.json` for counts by cell. All cases have a no-discount control in the same cell. These are fixed generated cases, not a random sample or evidence of population frequency. Per-line discounts, invoice percentage discounts, cess and other supplies were not exercised.

One example, `inter-discount-mixed-exclusive-1`, supplies ₹100 at 5%, ₹200 at 18%, and a ₹25 pre-GST invoice discount. The target allocates ₹8.33 and ₹16.67 to the two lines, exports taxable values ₹91.67 and ₹183.33, IGST ₹4.58 and ₹33, and a rounded total of ₹313. GSTProof reports no findings. Full target inputs, documents and findings are in `run.json`; `examples.json` has one case per matrix cell and a rounding example. A clean result covers only implemented rules and these inputs, not portal acceptance.

Reproduce with Node, a clean checkout at the pin and `GSTCHECK_FREE_GST_ROOT` pointing to it:

```sh
node scripts/expanded/free-gst.js
```

`checker-positive-control.json` records a separate deliberate ₹10 increase in one generated total, detected by GSTProof as rule 2189. This is a checker positive control, not a target result or target finding. Recreate both target positive controls with `node scripts/expanded/checker-positive-controls.js` using the saved target runs.

Replay output is written once under ignored `.local/expanded/`; existing files are not overwritten. Remove or rename a previous local replay before running the same command again. Committed results remain unchanged.
