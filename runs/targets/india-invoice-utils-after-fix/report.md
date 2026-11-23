# GSTProof run: india-invoice-utils

- Cases: 20
- Findings above tolerance: 0
- Rounding notes: 2
- Clean cases: 20
- Seed: 1
- Target commit: `68c1fc07db133d87e024a86f20674a924bdf4153`

| Case | Rule | Field | Expected | Actual | Difference | Severity |
| --- | --- | --- | ---: | ---: | ---: | --- |
| seed-15 | IRP-2227 | items[1].SgstAmt | 102.22 | 102.23 | 0.01 | rounding note |
| seed-15 | IRP-2234 | items[1].CgstAmt | 102.23 | 102.22 | -0.01 | rounding note |

## Rule sources

- Intra-state CGST and SGST are equal; each applicable GST component matches the taxable value and GST rate within the published ₹1 tolerance. ([source](https://einvoice6.gst.gov.in/content/validation-rules/ (rules 2227, 2234, 2235); https://einvoice6.gst.gov.in/content/validation-rules-for-e-invoicing-that-you-must-take-care-to-avoid-errors/))
