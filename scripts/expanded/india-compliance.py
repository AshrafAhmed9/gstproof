"""Run native EInvoiceData with synthetic precomputed ERPNext document fields."""
import json,sys
import frappe
from india_compliance.gst_india.utils import e_invoice as ei
from india_compliance.gst_india.utils import transaction_data as td
from india_compliance.gst_india.constants import GST_TAX_TYPES
D=frappe._dict
ei._=td._=lambda value:value
settings=D(sandbox_mode=0,enable_e_invoice=1,nil_exempt_e_invoice_treatment='Generate',gst_uom_map=[],generate_e_waybill_with_e_invoice=0)
frappe.get_cached_doc=lambda *args:settings
frappe.get_system_settings=lambda key:'Asia/Kolkata' if key=='time_zone' else 'Commercial Rounding'
ei.get_e_invoice_applicability_date=lambda *args:'2020-01-01'
ei._get_e_waybill_threshold=lambda *args:None
ei.format_date=td.format_date=lambda date,*args:'20/11/2026'
class Doc(D):
 @property
 def items(self): return self['items']
for case in json.load(sys.stdin):
 try:
  state='07' if case['supply']=='inter' else '27'; state_name='Delhi' if state=='07' else 'Maharashtra'
  addresses={'seller':D(name='seller',address_title='Synthetic Seller',address_line1='123 Example Road',address_line2='',city='Mumbai',pincode='400001',country='India',gstin='27ABCDE1234F1Z5',gst_state_number='27',gst_category='Registered Regular'),'buyer':D(name='buyer',address_title='Synthetic Buyer',address_line1='456 Example Road',address_line2='',city='Delhi' if state=='07' else 'Mumbai',pincode='110001' if state=='07' else '400001',country='India',gstin=state+'BCDEF1234F1Z5',gst_state_number=state,gst_category='Registered Regular')}
  frappe.get_cached_value=lambda doctype,name,*args,**kw:addresses[name].copy() if doctype=='Address' else None
  rows=[]; grand=0
  for i,line in enumerate(case['items']):
   taxable=line['gross']-line['discount']; rate=line['rate']; tax=round(taxable*rate/100,2); half=round(tax/2,2)
   row=D(idx=i+1,qty=1,taxable_value=taxable,gst_treatment='Taxable',gst_hsn_code='8504',item_name='Synthetic Goods',uom='NOS',item_code='SYNTHETIC',barcode='',batch_no='')
   for t in GST_TAX_TYPES:
    row[f'{t}_amount']=tax if t=='igst' and state!='27' else half if t in ('cgst','sgst') and state=='27' else 0
    row[f'{t}_rate']=rate if t=='igst' and state!='27' else rate/2 if t in ('cgst','sgst') and state=='27' else 0
   grand+=taxable+sum(row[f'{t}_amount'] for t in GST_TAX_TYPES);rows.append(row)
  grand=round(grand,2)
  invoice=Doc(doctype='Sales Invoice',docstatus=1,name='TEST-1',company='Synthetic Seller',customer_name='Synthetic Buyer',posting_date='2026-11-20',customer_address='buyer',company_address='seller',company_gstin=addresses['seller'].gstin,billing_address_gstin=addresses['buyer'].gstin,place_of_supply=state+'-'+state_name,items=rows,taxes=[],base_grand_total=grand,grand_total=grand,currency='INR',gst_category='Registered Regular',is_reverse_charge=0,is_return=0,is_debit_note=0,is_pos=0,advances=[],payments=[],outstanding_amount=grand)
  print(json.dumps({'case':case,'document':ei.EInvoiceData(invoice).get_data()}))
 except Exception as exc:
  print(json.dumps({'case':case,'harnessError':str(exc)}))
