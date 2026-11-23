# GSTProof run: @twin.techies/gst-invoice

- Cases: 1
- Findings above tolerance: 2
- Rounding notes: 0
- Clean cases: 0
- Target commit: `970efb5df48788f97548fca8baf3619849973a4e`

| Case | Rule | Field | Expected | Actual | Difference | Severity |
| --- | --- | --- | ---: | ---: | ---: | --- |
| twinntechies-line-discount-2189 | IRP-2189 | ValDtls.TotInvVal | 962 | 1062 | 100 | error |
| twinntechies-line-discount-2189 | IRP-2189-DISCOUNT-DOUBLE-COUNT | ValDtls.Discount | discount recorded once | matching line and invoice discounts with total not reflecting invoice subtraction | 100 | error |

## Rule sources

- A line discount repeated as an invoice-level discount can make the e-invoice total subtract the same discount twice. ([source](https://einvoice6.gst.gov.in/content/validation-rules/ (rule 2189); https://einvoice6.gst.gov.in/content/validation-rules-for-e-invoicing-that-you-must-take-care-to-avoid-errors/))
