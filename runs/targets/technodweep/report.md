# GSTProof run: Technodweep GST Invoice

- Cases: 20
- Findings above tolerance: 0
- Rounding notes: 2
- Clean cases: 20
- Seed: 1
- Target commit: `dcce9b6075e1e4d1fce373af0198ecbdecaeb3e6`

| Case | Rule | Field | Expected | Actual | Difference | Severity |
| --- | --- | --- | ---: | ---: | ---: | --- |
| seed-12 | IRP-2194 | items[1].total | 1559.26 | 1559.25 | -0.01 | rounding note |
| seed-15 | IRP-2194 | items[1].total | 1431.16 | 1431.15 | -0.01 | rounding note |

## Rule sources

- Line components and invoice component totals reconcile to their reported amounts. ([source](https://einvoice6.gst.gov.in/content/validation-rules/ (rules 2182–2187, 2194)))
