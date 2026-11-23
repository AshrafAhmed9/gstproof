# Pinned target fix proofs

These runs use synthetic invoices and the exact target commits shown below. The targets were not edited in their original evidence checkouts. No portal submission or maintainer contact was made.

| Target | Pin | Baseline → fixed checker errors | Target test result |
| --- | --- | ---: | --- |
| Rsam GST Billing | `92371194be55314a9bc30d78b82ef89e68e2746f` | 4 → 0 | Focused Node test: 1 fail → 2 pass; no upstream test script exists. |
| `@twin.techies/gst-invoice` | `970efb5df48788f97548fca8baf3619849973a4e` | ₹100 case 2 → 0; POS case 1 → 0 | Focused Node test: 2 fail → 3 pass; full Bun suite: 35 pass, 0 fail. |

The Rsam proof executes the calculation block in the pinned `client/src/pages/invoice-generator.tsx` with a synthetic React context. It checks that a ₹100 pre-supply discount changes taxable value from ₹1,000 to ₹900, CGST/SGST from ₹90 each to ₹81 each, and the rounded invoice total from ₹1,080 to ₹1,062. Its undiscounted control remains ₹1,180.

The Twinntechies proof invokes the pinned `computeInvoice()` and `toEInvoiceJSON()` exports. It confirms line discount is represented once in the item values and not deducted again in `ValDtls.Discount`, and that explicit place of supply `29` drives IGST and exported POS even when the buyer state is `27`. A no-override interstate control still defaults to buyer state and totals ₹1,180.

## Focused tests and results

The focused tests ([Rsam](rsam/pre-supply-discount.mjs) and [Twinntechies](twinntechies/invoice-json-fixes.mjs)) require separate checkouts of the targets at the pins above. The patch files and maintainer drafts remain private local artifacts and are not included in this repository. The saved [baseline](baseline/results.json) and [fixed](fixed/results.json) results record the checker comparison.

The focused red/green tests used Node `v22.23.5`. The Twinntechies native suite used Bun `1.4.5` and passed 35 tests. The checker comparison used Node `v26.4.0`; its separate case-level output does not claim that an e-invoice was rejected by a portal.

## Limits

Rsam’s focused proof tests its actual calculation block, not a browser-rendered invoice or database write. The source mapping to the saved item array and discount total is part of the patch. Twinntechies’ tests exercise its calculation and JSON functions directly; no live IRP call was made. The place-of-supply result is an input-context reconciliation, not a claim that this exact JSON would be rejected under IRP rule 2174.
