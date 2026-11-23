# Billy native calculation expansion

Pinned upstream commit `2ea6f2780219aae71f30521e9ecf6ae1356ebb8d`; synthetic data only. Reproduce from the GSTProof root with Node 22.23.2 and a clean checkout at that commit:

```sh
GSTPROOF_BILLY_ROOT=/path/to/billy node scripts/run-expanded-node.js billy replay
```

600 cases: two supply contexts, five invoice-wide rates (0, 5, 12, 18, 28%), one to three native line items, 0% or 10% native discount, and ten deterministic amount combinations per cell. The unmodified `calculateLineItemAmount` and `calculateTotals` functions execute after Node strips TypeScript types. The harness selects GST heads from the supplied context; this does not test place-of-supply selection. The function has one rate for the whole invoice, so mixed rates are **not covered**. No UI, persistence, exporter, portal, or real invoices were tested.

The native result provides subtotal, discount, tax heads and total. The adapter derives taxable as subtotal less native discount, and represents the invoice as a single aggregate line because the target does not return line-level taxes. This is a checker-compatible representation, not a native exported line. `baseline.json` and `current.json` retain all cases with findings plus counts and a SHA-256 of the complete deterministic case array serialized by `JSON.stringify`. Reproduction regenerates the full array in memory; the compact artifacts do not contain all clean inputs.

Before the checker correction, GSTProof produced 28 error findings in 21 cases and 38 rounding notes. Fourteen errors are reconciliation artifacts where identical raw line and header head values are rounded differently by the checker (e.g. case `billy-67`: raw CGST and SGST 21.525 in both places, displayed expected and actual both 21.53); six IGST reconciliation errors are the same class. The remaining eight discounted-total errors involve sub-paisa native values and the checker's rounded-head calculation (e.g. `billy-71`: native 61.425 versus expected 61.44); these require a defined output rounding policy before attributing a defect. The current checker rerun produced 0 errors and 177 rounding notes. These are not asserted as upstream defects. A deliberate ₹100 mutation of the aggregate line total was detected in all 600 checker positive controls; those mutations were not target results.

## Presentation follow-up

The native `formatCurrency` in `packages/invoice-core/src/invoice.ts` uses `Intl.NumberFormat` with two decimals by default; the web `apps/web/components/invoice/totals-section.tsx` applies it separately to each head and total. `scripts/expanded/billy-presentation.js` reruns the native calculator and formatter for all eight discounted cases; `presentation.json` records results. In each, the displayed total is ₹0.01 below the former checker expected amount, and ₹0.01 above the sum of displayed subtotal minus discount plus displayed CGST and SGST. For `billy-71`, that sum is ₹61.42, the displayed total is ₹61.43, and the former checker expected ₹61.44. Its reported raw difference of ₹0.02 overstated the displayed difference. This is a one-paisa presentation reconciliation difference, not a material target finding. Billy's CLI and MCP expose raw totals, so this UI observation is scoped to the displayed invoice.

```sh
GSTPROOF_BILLY_ROOT=/path/to/billy node scripts/expanded/billy-presentation.js
```

`packages/invoice-core/src/types.ts` defines a single invoice `taxRate`; `invoice.ts` applies it after summing line items. `totals-section.tsx` renders that same invoice-level rate. No independent mixed-rate calculation was found in these paths.

Replay output is written once under ignored `.local/expanded/`; existing files are not overwritten. Remove or rename a previous local replay before running the same command again. Committed results remain unchanged.
