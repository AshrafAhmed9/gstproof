# Phase 1 probe exit check

Synthetic invoices only. These runs exercised pinned target source through local adapters and the rule engine.

| Probe | Target commit | Findings above tolerance | Key result | Status |
| --- | --- | ---: | --- | --- |
| rsam | `92371194be55314a9bc30d78b82ef89e68e2746f` | 4 | totals.taxable: 900 → 1000 (100); totals.cgst: 81 → 90 (9); totals.sgst: 81 → 90 (9); totals.total: 1062 → 1080 (18) | pass |
| twinntechies-2189 | `970efb5df48788f97548fca8baf3619849973a4e` | 2 | ValDtls.TotInvVal: 962 → 1062 (100); ValDtls.Discount: discount recorded once → matching line and invoice discounts with total not reflecting invoice subtraction (100) | pass |
| twinntechies-pos | `970efb5df48788f97548fca8baf3619849973a4e` | 1 | BuyerDtls.Pos: 29 → 27 (n/a) | pass |
| free-gst-clean | `a550d9ee6c4c9618833e091d08d048066bafb30c` | 0 | no findings | pass |

Full case inputs and findings are in the corresponding `run.json` files.
