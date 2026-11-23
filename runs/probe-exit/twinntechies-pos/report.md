# GSTProof run: @twin.techies/gst-invoice

- Cases: 1
- Findings above tolerance: 1
- Rounding notes: 0
- Clean cases: 0
- Target commit: `970efb5df48788f97548fca8baf3619849973a4e`

| Case | Rule | Field | Expected | Actual | Difference | Severity |
| --- | --- | --- | ---: | ---: | ---: | --- |
| twinntechies-place-of-supply-override | IGST-7-8/IRP-2172-2174 | BuyerDtls.Pos | 29 | 27 |  | error |

## Rule sources

- Ordinary intra-state supplies use CGST and SGST; inter-state supplies, including supplies to SEZ, use IGST. ([source](https://www.indiacode.nic.in/bitstream/123456789/2251/4/a2017-13.pdf#section-7; https://www.indiacode.nic.in/bitstream/123456789/2251/4/a2017-13.pdf#section-8; https://einvoice6.gst.gov.in/content/validation-rules/ (rules 2172, 2174)))
