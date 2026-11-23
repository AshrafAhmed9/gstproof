# Offline IRP rule coverage

Rules were checked against the [IRIS IRP validation table](https://einvoice6.gst.gov.in/content/validation-rules/) and its [published value-validation notes](https://einvoice6.gst.gov.in/content/validation-rules-for-e-invoicing-that-you-must-take-care-to-avoid-errors/). This is an offline arithmetic and internal-consistency check, not a full JSON-schema validator or a prediction of IRN acceptance.

Statutory sources are the official CBIC texts of the [CGST Act](https://cbic-gst.gov.in/hindi/CGST-bill-e.html) and [IGST Act](https://cbic-gst.gov.in/hindi/IGST-bill-e.html). IRP-specific rules cite the official IRIS IRP table or its detailed values article.

## Covered

| IRP rule | Offline check |
| --- | --- |
| 2172, 2174 | Intra/inter-state tax-head selection using supplier state and exported POS, including `IgstOnIntra` handling. |
| 2182–2187 | Header taxable, CGST, SGST, IGST, cess and state-cess totals equal their line sums. |
| 2189 | `TotInvVal = Σ TotItemVal + OthChrg − Discount + RndOffAmt`; inclusive ±₹1 is a rounding note, above it is an error. |
| 2193 | Line taxable value equals gross less line discount. |
| 2194 | Line total equals taxable plus applicable tax/cess/other charges; reverse-charge and EXPWP accept the published with-tax or without-tax value; inclusive ±₹1 is a rounding note. |
| 2211–2213 | Supplier and recipient GSTIN are not the same; supplier is not URP; B2B recipient is not URP. |
| 2227 | Intra-state CGST equals SGST. A one-paisa split is shown as a rounding note only when both component amounts independently remain within rule 2234's published ±₹1 tolerance; the portal's acceptance of that case is not inferred. Larger splits remain findings because rule 2227 itself states equality and publishes no tolerance. |
| 2228, 2233 | At least one item exists and line serial numbers are unique. |
| 2232, 2242, 2261 | Export and domestic POS/state-code 96 consistency. |
| 2234, 2235 | Applicable CGST/SGST or IGST equals the taxable value times the declared rate; published ±₹1 is a rounding note. Skips CRN/DBN and allows zero IGST for EXPWOP/SEZWOP. IRP RSP/master-driven HSN/date relaxation is not modeled. |
| 2238, 2239 | Quantity and UQC fields are present (quantity must be positive). |
| 2240 | GST rate is in the standard rate list, including 40% added to the IRP production master on 21 Sep 2025. |
| 2243, 2258–2260, 2265 | POS and declared party state codes use the embedded offline state-code set; party GSTIN prefixes match declared state codes. |
| 2262, 2268, 2294 | IGST-on-intra state relation, export/SEZ exclusion, and reverse-charge flag consistency. |
| 2266, 2267 | Ad-valorem cess and state cess are checked against taxable value and declared rate; CRN/DBN skip rate-based checks; non-ad-valorem amounts are only summed. |
| 2163 | Future document date check. |

The pre-supply discount rule checks invoice-level discounts against aggregate taxable value after subtracting separately recorded line discounts. When a header discount exists, it does not invent a per-line allocation. The app tax rule verifies tax for a single rate without needing an allocation; for mixed-rate invoices with a header discount, it checks aggregate taxable value but suppresses an independently derived tax expectation unless allocation context is supplied.

The rule also checks an adapter-provided expected POS independently of serialized JSON. That input-context finding is not labeled as a 2174 failure when the JSON's own POS and tax heads agree with each other.

## Not covered offline

- GSTIN registration, active/cancelled status, taxpayer type, SEZ status, e-invoice enablement, GSTIN-to-name mapping, and turnover-based report windows require current registry or taxpayer context.
- HSN validity/classification, UQC master membership, pin-code/state mapping, port/country/currency codes and other master-dependent validations require current IRP masters. The checker only verifies that the UQC field is present.
- RSP-dependent HSN/date relaxation for rules 2194, 2234 and 2235 is not evaluated; no RSP or current HSN master is available offline.
- A one-paisa 2227 note is based on each component being within the separate 2234 tolerance. The published 2227 row itself says the heads must be equal and does not state a tolerance; the note is not a prediction that the IRP will accept it.
- Cess non-ad-valorem calculation cannot be inferred from a cess rate alone; only line and invoice sums are checked.
- Full schema field presence/types/lengths, conditional fields and business-type exceptions are not implemented. The check for required quantity/UQC and non-empty/unique line items is narrower than schema validation.
- CLI `check-json` rejects non-object input, missing or empty `ItemList`, missing `ValDtls`, and missing minimal arithmetic inputs (`SellerDtls.Stcd`, `BuyerDtls.Pos`, numeric `ValDtls.TotInvVal`, and numeric line `TotAmt`, `AssAmt`, `GstRt`, `TotItemVal`). This is an input gate, not full schema validation; adapter `check` mode is unchanged.
- Request authentication, header identity, duplicate IRN, IRN ownership/status, cancellation timing, signature verification, and portal/API operational rules cannot be determined from an invoice JSON file alone.

The app-level rule for invoice discount calculation assumes the pre-supply discount is qualifying under CGST section 15(3)(a), as declared by adapter context. It does not distribute a mixed-rate invoice discount across lines without target-specific allocation evidence; no proportional allocator is active.

## Inactive or partial rule modules

- `rules/discount-double-count-app.js` is retained for reference but is not registered in `rules/index.js`; it produces no findings. The active app discount calculation rule is `GST-CALCULATION-AFTER-DISCOUNT`.
- `rules/rounding-note.js` is a no-op module. Active arithmetic rules create their own rounding-note findings using the tolerance attached to each sourced validation; this module does not independently scan invoices.
- App invoices with a mixed GST-rate header discount have their aggregate taxable value checked, but the tax-head expectation is skipped when no target-specific allocation is available.

The offline state-code set and standard GST-rate list are snapshots in code, not downloaded at runtime. Review them against the cited portal sources before relying on a newer master revision.
