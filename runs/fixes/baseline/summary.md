# Fix verification: baseline

Runtime: v26.4.0. Synthetic invoices only; targets stay at their pinned commits.

| Probe | Target commit | Errors | Findings |
| --- | --- | ---: | --- |
| rsam-pre-supply-discount | `92371194be55314a9bc30d78b82ef89e68e2746f` | 4 | CGST-15(3)(a): 900 → 1000 (100); GST-CALCULATION-AFTER-DISCOUNT: 81 → 90 (9); GST-CALCULATION-AFTER-DISCOUNT: 81 → 90 (9); GST-CALCULATION-AFTER-DISCOUNT: 1062 → 1080 (18) |
| twinntechies-line-discount-2189 | `970efb5df48788f97548fca8baf3619849973a4e` | 2 | IRP-2189: 962 → 1062 (100); IRP-2189-DISCOUNT-DOUBLE-COUNT: discount recorded once → matching line and invoice discounts with total not reflecting invoice subtraction (100) |
| twinntechies-place-of-supply-override | `970efb5df48788f97548fca8baf3619849973a4e` | 1 | IGST-7-8/IRP-2172-2174: 29 → 27 (null) |
