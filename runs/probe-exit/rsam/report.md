# GSTProof run: Rsam GST Billing

- Cases: 1
- Findings above tolerance: 4
- Rounding notes: 0
- Clean cases: 0
- Target commit: `92371194be55314a9bc30d78b82ef89e68e2746f`

| Case | Rule | Field | Expected | Actual | Difference | Severity |
| --- | --- | --- | ---: | ---: | ---: | --- |
| rsam-pre-supply-discount | CGST-15(3)(a) | totals.taxable | 900 | 1000 | 100 | error |
| rsam-pre-supply-discount | GST-CALCULATION-AFTER-DISCOUNT | totals.cgst | 81 | 90 | 9 | error |
| rsam-pre-supply-discount | GST-CALCULATION-AFTER-DISCOUNT | totals.sgst | 81 | 90 | 9 | error |
| rsam-pre-supply-discount | GST-CALCULATION-AFTER-DISCOUNT | totals.total | 1062 | 1080 | 18 | error |

## Rule sources

- A discount given at or before supply and recorded on the invoice is deducted from the taxable value. ([source](https://www.indiacode.nic.in/bitstream/123456789/15689/5/A2017-12.pdf#section-15; https://einvoice6.gst.gov.in/content/validation-rules/ (rule 2193)))
- A qualifying invoice discount reduces the taxable base before the applicable GST heads and payable total are calculated. ([source](https://www.indiacode.nic.in/bitstream/123456789/15689/5/A2017-12.pdf#section-15; https://www.indiacode.nic.in/bitstream/123456789/2251/4/a2017-13.pdf#section-7; https://www.indiacode.nic.in/bitstream/123456789/2251/4/a2017-13.pdf#section-8))
