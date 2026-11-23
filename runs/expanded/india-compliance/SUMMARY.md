# Expanded India Compliance generator run

Pinned India Compliance `2a5530bf542a2c321e56f87a9517235b2fa410c6`, Frappe `2a8ec080d4392fd0a032af4452e7f9373ffbb58c`, ERPNext `2a98abcac708a9f782abd8f10c46e3bc5c12e623`; tracked files unmodified. The unmodified `EInvoiceData.get_data()` generated every document using real framework imports and mocked site settings, address lookups, applicability date, translation and date formatting. There was no ERPNext site or portal call. The GSTIN-shaped strings are synthetic; their checksum validity is not established by this run.

The fixed matrix is 2 supply locations × 2 precomputed net-value states (no discount or ₹20 removed from the first line before document creation) × 2 rate patterns (one 5% line or 5% and 18% lines) × 40 distinct price pairs: **320 completed, 0 failed, 0 cases with errors and 0 cases with rounding notes**. All 8 combinations have 40 cases; see `matrix.json`. Each discounted input has a matched no-discount control. These are fixed generated cases, not population estimates.

**Discount limitation:** the adapter computes net taxable amounts and supplies the tax components and grand total as synthetic ERPNext document fields. The native generator exports those fields; it does not receive the original gross or discount and emits zero line discount. Thus this run tests export arithmetic and tax-head handling for pre-discounted values, not ERPNext discount calculation or discount representation. No tax-inclusive pricing, native ERPNext calculation, cash/header discount, cess or live Frappe database is exercised.

Example `inter-discount-mixed-1`: supplied net taxable amounts ₹80 and ₹200, with synthetic IGST ₹4 and ₹36 and grand total ₹320; the native generator exported those values, and GSTProof reported no findings. Full inputs, documents and findings are in `run.json`; `examples.json` has one per matrix cell.

Reproduce using the same clean three checkouts and Python environment described in `runs/targets/INVENTORY.md`, with `GSTPROOF_IC_ROOT`, `GSTPROOF_FRAPPE_ROOT`, `GSTPROOF_ERPNEXT_ROOT` and `GSTPROOF_IC_PYTHON` set:

```sh
node scripts/expanded/india-compliance.js
```

## Native Sales Invoice calculation attempt

We additionally tried to construct ERPNext's real `SalesInvoice` and pass it to `erpnext.controllers.taxes_and_totals.calculate_taxes_and_totals` with a synthetic item and a net-total discount. Both classes import from the pinned source. In the offline import-only environment, construction stops first at Frappe's `Document.meta` lookup: `frappe.get_meta` calls `frappe.client_cache.get_value`, but `frappe.client_cache` is `None` because no site/cache is configured. A preceding `frappe.get_doc` attempt without a site failed at `frappe.local.site`; setting a synthetic site then reached unbound `frappe.db` for the DocType controller lookup. No native invoice calculation ran, and these attempts are not counted as additional target cases. A faithful Frappe site or tested metadata/cache fixture is needed before claiming native discount calculation coverage.

The final attempt is preserved in `scripts/expanded/india-sales-invoice-attempt.py`. With the same three checkout paths on `PYTHONPATH` and the tested virtual environment, run `python scripts/expanded/india-sales-invoice-attempt.py`; the expected observed failure is `AttributeError: 'NoneType' object has no attribute 'get_value'` in `frappe.get_meta`. No synthetic arithmetic was substituted for ERPNext's calculator in the attempt.

`checker-positive-control.json` records a separate deliberate ₹10 increase in the generated total, detected by GSTProof as rule 2189. This is a checker positive control, not a target result or target finding. Recreate both target positive controls with `node scripts/expanded/checker-positive-controls.js` using the saved target runs.

Replay output is written once under ignored `.local/expanded/`; existing files are not overwritten. Remove or rename a previous local replay before running the same command again. Committed results remain unchanged.
