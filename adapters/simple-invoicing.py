"""Run the pinned project's actual calculator and tax split on synthetic input."""
import json
import os
import sys
from decimal import Decimal
from types import SimpleNamespace

os.environ.setdefault('DATABASE_URL', 'sqlite://')
os.environ.setdefault('SECRET_KEY', 'synthetic-only')
sys.path.insert(0, os.path.join(os.environ['GSTPROOF_SIMPLE_ROOT'], 'backend'))
from src.services.invoice_processor import InvoiceProcessor
from src.services.gst_tax_service import assign_item_tax_split

input_data = json.load(sys.stdin)
validated = []
for item in input_data['items']:
    schema = SimpleNamespace(unit_price=item['rate'], gst_rate=item['gstRate'],
                             discount_type='flat', discount_value=item.get('discount', 0))
    product = SimpleNamespace(price=item['rate'], gst_rate=item['gstRate'])
    validated.append((schema, product, Decimal(str(item['quantity']))))
rows = InvoiceProcessor(None).calculate_totals(validated, input_data.get('taxInclusive', False))
items = [SimpleNamespace(**{key: float(row[key]) for key in ('taxable_amount', 'tax_amount', 'line_total', 'gst_rate')}) for row in rows]
assign_item_tax_split(items, interstate_supply=input_data['supplierState'] != input_data['placeOfSupply'], tax_inclusive=input_data.get('taxInclusive', False))
result = []
for source, row, item in zip(input_data['items'], rows, items):
    result.append(dict(lineNo=source['lineNo'], gross=source['rate'] * source['quantity'], discount=float(row['discount_amount']), taxable=item.taxable_amount, taxRate=item.gst_rate, cgst=item.cgst_amount, sgst=item.sgst_amount, igst=item.igst_amount, total=item.line_total))
def total(key):
    return round(sum(item[key] for item in result), 2)
print(json.dumps(dict(supplierState=input_data['supplierState'], buyerState=input_data['buyerState'], placeOfSupply=input_data['placeOfSupply'], expectedPlaceOfSupply=input_data['placeOfSupply'], documentType='INV', discount=dict(amount=0, treatment='pre-supply'), items=result, totals=dict(taxable=total('taxable'), cgst=total('cgst'), sgst=total('sgst'), igst=total('igst'), discount=0, roundOff=0, total=total('total')))))
