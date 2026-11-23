"""Attempt native ERPNext SalesInvoice calculation without a configured site."""
import frappe
from erpnext.accounts.doctype.sales_invoice.sales_invoice import SalesInvoice
from erpnext.controllers.taxes_and_totals import calculate_taxes_and_totals
frappe.local.site = 'synthetic.local'
invoice = SalesInvoice({'doctype': 'Sales Invoice', 'company': 'Synthetic Seller', 'currency': 'INR', 'conversion_rate': 1, 'apply_discount_on': 'Net Total', 'discount_amount': 20, 'items': [{'doctype': 'Sales Invoice Item', 'item_code': 'SYNTHETIC', 'qty': 1, 'rate': 100}]})
calculate_taxes_and_totals(invoice)
print(invoice.as_dict())
