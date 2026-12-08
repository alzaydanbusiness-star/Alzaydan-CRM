import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Calendar,
  MapPin,
  Building2,
  User,
  Phone,
  Mail,
  Plus,
  Minus,
  Search,
  Package,
  Trash2,
  Calculator,
  Save,
  ChevronDown,
  ChevronUp,
  Receipt,
  X
} from 'lucide-react';
import { AlZaydanCrest } from '../../../components/AlZaydanLogo';
import { getStoredInventory, syncInventoryFromD1 } from '../../../utils/inventoryStorage';
import {
  getCompanyDetails,
  UAE_LOCATIONS,
  getTaxTypes,
  num,
  round2,
  fmtAED,
  fmt2,
  ddmmyyyyToIso,
  isoToDdmmyyyy,
  lineAmount,
  computeInvoiceTotals
} from '../../../utils/taxInvoiceUtils';

const inputCls =
  'w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:border-[#16477A] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-600';
const labelCls = 'block text-[11px] font-bold text-[#011635] mb-1';
const Req = () => <span className="text-rose-500">*</span>;

function StockBadge({ stock, qty }) {
  if (stock === undefined || stock === null || stock === '') {
    return <span className="text-[10px] text-slate-400 font-semibold">Custom</span>;
  }
  const s = Number(stock) || 0;
  let cls = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let text = `In Stock: ${s}`;
  if (s <= 0) {
    cls = 'bg-rose-50 text-rose-700 border-rose-200';
    text = 'Out of Stock';
  } else if (qty > s) {
    cls = 'bg-amber-50 text-amber-700 border-amber-200';
    text = `Only ${s} left`;
  }
  return <span className={`inline-block px-1.5 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap ${cls}`}>{text}</span>;
}

export default function TaxInvoiceForm({
  form,
  setForm,
  isEditing = false,
  isSubmitting = false,
  onSubmit,
  onCancel,
  customerOptions = [],
  onCustomerSelect,
  orderGroups = { orders: [], quotations: [], opportunities: [] },
  onOrderSelect
}) {
  const [inventory, setInventory] = useState(() => getStoredInventory());
  const [productQuery, setProductQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [showMore, setShowMore] = useState(false);
  const [showClientEmail, setShowClientEmail] = useState(Boolean(form.customerEmail));
  const searchWrapRef = useRef(null);

  // Load real products from the inventory (Cloudflare D1)
  useEffect(() => {
    const refresh = () => setInventory(getStoredInventory());
    window.addEventListener('alzaydan_inventory_updated', refresh);
    syncInventoryFromD1().then((list) => Array.isArray(list) && setInventory(list));
    return () => window.removeEventListener('alzaydan_inventory_updated', refresh);
  }, []);

  useEffect(() => {
    const onDoc = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setShowResults(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const results = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    const list = Array.isArray(inventory) ? inventory : [];
    const filtered = q
      ? list.filter(
          (p) =>
            String(p.product_name || '').toLowerCase().includes(q) ||
            String(p.product_code || '').toLowerCase().includes(q) ||
            String(p.description || '').toLowerCase().includes(q)
        )
      : list;
    return filtered.slice(0, 30);
  }, [inventory, productQuery]);

  const totals = useMemo(() => computeInvoiceTotals(form), [form]);
  const COMPANY_DETAILS = getCompanyDetails();
  const TAX_TYPES = getTaxTypes();
  const items = form.products || [];
  const vatLabel = form.vatType === 'Without VAT' ? 'No VAT' : `${num(form.vatRate)}%`;
  const taxTypeId =
    form.vatType === 'Without VAT' ? 'none' : num(form.vatRate) === 0 ? 'zero' : 'vat5';

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const setItems = (updater) =>
    setForm((prev) => {
      const next = typeof updater === 'function' ? updater(prev.products || []) : updater;
      return { ...prev, products: next.map((p) => ({ ...p, total: lineAmount(p) })) };
    });

  const addInventoryProduct = (p) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (it) => (it.inventoryId && String(it.inventoryId) === String(p.id)) || (it.itemCode && it.itemCode === p.product_code)
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: num(next[idx].quantity) + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          inventoryId: p.id,
          itemName: p.product_name,
          itemCode: p.product_code,
          description: p.description || '',
          uom: p.unit ? p.unit.charAt(0) + p.unit.slice(1).toLowerCase() : 'Pcs',
          brand: '',
          image: p.product_image || '',
          stock: p.quantity,
          quantity: 1,
          price: num(p.selling_price)
        }
      ];
    });
    setProductQuery('');
    setShowResults(false);
    setHighlight(0);
  };

  const addCustomLine = () => {
    const name = productQuery.trim();
    setItems((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        itemName: name,
        itemCode: '',
        uom: 'Pcs',
        brand: '',
        quantity: 1,
        price: 0
      }
    ]);
    setProductQuery('');
    setShowResults(false);
  };

  const handleAddProductClick = () => {
    if (results.length > 0 && productQuery.trim()) {
      addInventoryProduct(results[Math.min(highlight, results.length - 1)]);
    } else if (productQuery.trim()) {
      addCustomLine();
    } else {
      setShowResults(true);
    }
  };

  const onSearchKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowResults(true);
      setHighlight((h) => Math.min(h + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleAddProductClick();
    } else if (e.key === 'Escape') {
      setShowResults(false);
    }
  };

  const changeItem = (index, patch) => setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  const removeItem = (index) => setItems((prev) => prev.filter((_, i) => i !== index));

  const customFields = Array.isArray(form.customFields) ? form.customFields : [];
  const setCustomFields = (next) => update({ customFields: next });

  return (
    <div className="bg-[#F4F7FC] rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-6 space-y-5 animate-in fade-in duration-150">
      <form onSubmit={onSubmit} className="space-y-5 text-xs">
        {/* Title + close */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#011635]" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#011635]">
              {isEditing ? 'Edit Tax Invoice' : 'Add Tax Invoice'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top bar: Invoice No, dates, location, tax type */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="col-span-2 lg:col-span-1">
            <label className={labelCls}>Invoice No <Req /></label>
            <input
              type="text"
              required
              value={form.invoiceNumber}
              onChange={(e) => update({ invoiceNumber: e.target.value })}
              className={`${inputCls} font-bold font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Invoice Date <Req /></label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                required
                value={ddmmyyyyToIso(form.invoiceDate)}
                onChange={(e) => update({ invoiceDate: isoToDdmmyyyy(e.target.value) })}
                className={`${inputCls} pl-8`}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Due Date</label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={ddmmyyyyToIso(form.invoiceDueDate)}
                onChange={(e) => update({ invoiceDueDate: isoToDdmmyyyy(e.target.value) })}
                className={`${inputCls} pl-8`}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Location <Req /></label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                required
                value={form.paymentLocation || ''}
                onChange={(e) => update({ paymentLocation: e.target.value })}
                className={`${inputCls} pl-8 cursor-pointer`}
              >
                <option value="">Select</option>
                {[...new Set([...UAE_LOCATIONS, form.paymentLocation].filter(Boolean))].map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Tax Type <Req /></label>
            <select
              value={taxTypeId}
              onChange={(e) => {
                const t = TAX_TYPES.find((x) => x.id === e.target.value) || TAX_TYPES[0];
                update({ vatType: t.vatType, vatRate: t.vatRate });
              }}
              className={`${inputCls} font-bold cursor-pointer`}
            >
              {TAX_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Your Details | Client's Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Your Details (company profile, same as PDF header) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF0FA] border-b border-slate-200">
              <Building2 className="w-4 h-4 text-[#011635]" />
              <span className="text-sm font-extrabold text-[#011635]">Your Details</span>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex gap-3">
                <div className="w-24 h-24 shrink-0 rounded-lg bg-slate-50 border border-slate-200 flex flex-col items-center justify-center gap-1">
                  <AlZaydanCrest className="w-12 h-8" twoTone />
                  <span className="text-[9px] font-black text-[#011635] leading-none">AL ZAYDAN</span>
                  <span className="text-[6px] font-bold tracking-wider text-[#16477A] leading-none">INTERNATIONAL FZE</span>
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div>
                    <label className={labelCls}>Business Name</label>
                    <input disabled value={COMPANY_DETAILS.businessName} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input disabled value={COMPANY_DETAILS.phone} className={`${inputCls} pl-8`} />
                    </div>
                    <div>
                      <input disabled value={`TRN ${COMPANY_DETAILS.trn}`} className={`${inputCls} font-mono`} />
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className={labelCls}>Address</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input disabled value={COMPANY_DETAILS.address} className={`${inputCls} pl-8`} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Location</label>
                  <input disabled value={COMPANY_DETAILS.location} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Email</label>
                  <input disabled value={COMPANY_DETAILS.email} className={inputCls} />
                </div>
              </div>
              <p className="text-[10px] text-slate-400">These are your company details as printed on the invoice PDF.</p>
            </div>
          </div>

          {/* Client's Details */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF0FA] border-b border-slate-200">
              <User className="w-4 h-4 text-[#011635]" />
              <span className="text-sm font-extrabold text-[#011635]">Client&apos;s Details</span>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex gap-3">
                <div className="w-24 h-24 shrink-0 rounded-lg bg-[#EAF0FA] border border-slate-200 flex items-center justify-center">
                  <Building2 className="w-10 h-10 text-[#16477A]" />
                </div>
                <div className="flex-1 space-y-2 min-w-0">
                  <div>
                    <label className={labelCls}>Business Name <Req /></label>
                    <input
                      required
                      list="tax-invoice-customers"
                      value={form.customer}
                      placeholder="Search or type customer name"
                      onChange={(e) => {
                        const v = e.target.value;
                        const match = customerOptions.find((c) => c.name.toLowerCase() === v.trim().toLowerCase());
                        if (match) onCustomerSelect?.(match.name);
                        else update({ customer: v });
                      }}
                      className={inputCls}
                    />
                    <datalist id="tax-invoice-customers">
                      {customerOptions.map((c) => (
                        <option key={c.name} value={c.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={form.customerPhone || ''}
                        placeholder="Phone"
                        onChange={(e) => update({ customerPhone: e.target.value })}
                        className={`${inputCls} pl-8`}
                      />
                    </div>
                    <input
                      value={form.customerTrn || ''}
                      placeholder="TRN (Tax Registration No.)"
                      onChange={(e) => update({ customerTrn: e.target.value })}
                      className={`${inputCls} font-mono`}
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className={labelCls}>Address</label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={form.customerAddress || ''}
                    placeholder="Client address"
                    onChange={(e) => update({ customerAddress: e.target.value })}
                    className={`${inputCls} pl-8`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelCls}>Location</label>
                  <select
                    value={form.customerLocation || ''}
                    onChange={(e) => update({ customerLocation: e.target.value, ...(e.target.value ? { paymentLocation: e.target.value } : {}) })}
                    className={`${inputCls} cursor-pointer`}
                  >
                    <option value="">Select</option>
                    {[...new Set([...UAE_LOCATIONS, form.customerLocation].filter(Boolean))].map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Attention</label>
                  <input
                    value={form.attention || ''}
                    placeholder="Contact person"
                    onChange={(e) => update({ attention: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              {showClientEmail && (
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.customerEmail || ''}
                    placeholder="Client email"
                    onChange={(e) => update({ customerEmail: e.target.value })}
                    className={`${inputCls} pl-8`}
                  />
                </div>
              )}
              {customFields.map((f, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={f.label}
                    placeholder="Field name"
                    onChange={(e) => setCustomFields(customFields.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    className={`${inputCls} w-1/3`}
                  />
                  <input
                    value={f.value}
                    placeholder="Value"
                    onChange={(e) => setCustomFields(customFields.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => setCustomFields(customFields.filter((_, j) => j !== i))}
                    className="px-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Remove field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <div className="flex items-center gap-4 pt-1 text-[#16477A] font-semibold">
                {!showClientEmail && (
                  <button type="button" onClick={() => setShowClientEmail(true)} className="flex items-center gap-1.5 hover:underline cursor-pointer">
                    <Mail className="w-3.5 h-3.5" /> Add Email
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCustomFields([...customFields, { label: '', value: '' }])}
                  className="flex items-center gap-1.5 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Custom Fields
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Products + Calculation */}
        <div className="grid grid-cols-1 2xl:grid-cols-3 gap-4 items-start">
          <div className="2xl:col-span-2 space-y-4 min-w-0">
            {/* Add Product (inventory search) */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF0FA] border-b border-slate-200 rounded-t-xl">
                <Package className="w-4 h-4 text-[#011635]" />
                <span className="text-sm font-extrabold text-[#011635]">Add Product</span>
                <span className="text-[10px] text-slate-500 font-medium ml-auto">
                  {inventory.length} products in inventory
                </span>
              </div>
              <div className="p-4 flex flex-col sm:flex-row gap-2" ref={searchWrapRef}>
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={productQuery}
                    onChange={(e) => {
                      setProductQuery(e.target.value);
                      setShowResults(true);
                      setHighlight(0);
                    }}
                    onFocus={() => setShowResults(true)}
                    onKeyDown={onSearchKey}
                    placeholder="Search product by name or SKU..."
                    className={`${inputCls} pl-9 py-2.5`}
                  />
                  {showResults && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto">
                      {results.length === 0 ? (
                        <div className="px-3 py-3 text-slate-500">
                          {inventory.length === 0 ? 'Loading inventory…' : 'No matching product in inventory.'}
                          {productQuery.trim() && (
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                addCustomLine();
                              }}
                              className="block mt-1 text-[#16477A] font-bold hover:underline cursor-pointer"
                            >
                              + Add “{productQuery.trim()}” as a custom item
                            </button>
                          )}
                        </div>
                      ) : (
                        results.map((p, i) => (
                          <button
                            type="button"
                            key={p.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              addInventoryProduct(p);
                            }}
                            onMouseEnter={() => setHighlight(i)}
                            className={`w-full text-left px-3 py-2 flex items-center gap-3 border-b border-slate-100 last:border-0 cursor-pointer ${
                              i === highlight ? 'bg-blue-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="w-8 h-8 rounded-md bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {p.product_image ? (
                                <img src={p.product_image} alt="" className="w-full h-full object-contain" />
                              ) : (
                                <Package className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-slate-900 truncate">{p.product_name}</div>
                              <div className="text-[10px] font-mono text-slate-500">{p.product_code}</div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono font-bold text-slate-900">{fmtAED(p.selling_price)}</div>
                              <div className="mt-0.5">
                                <StockBadge stock={p.quantity} qty={0} />
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleAddProductClick}
                  className="px-4 py-2.5 bg-[#011635] hover:bg-[#07244a] text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>
            </div>

            {/* Invoice Items */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <Package className="w-4 h-4 text-[#011635]" />
                <span className="text-sm font-extrabold text-[#011635]">Invoice Items ({items.length})</span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="bg-[#011635] text-white text-[10px] font-bold">
                    <tr>
                      <th className="py-2.5 px-2 w-8">#</th>
                      <th className="py-2.5 px-2">Product</th>
                      <th className="py-2.5 px-2">SKU</th>
                      <th className="py-2.5 px-2">Stock</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-2 text-right">Unit Price (AED)</th>
                      <th className="py-2.5 px-2 text-right">VAT ({vatLabel})</th>
                      <th className="py-2.5 px-2 text-right">Line Total (AED)</th>
                      <th className="py-2.5 px-2 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-400">
                          No items yet. Search the inventory above to add products.
                        </td>
                      </tr>
                    ) : (
                      items.map((it, idx) => {
                        const amt = lineAmount(it);
                        const lineVat = round2((amt * totals.vatRate) / 100);
                        return (
                          <tr key={it.id || idx} className="align-middle">
                            <td className="py-2 px-2 font-bold text-slate-700">{idx + 1}</td>
                            <td className="py-2 px-2">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-md bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                  {it.image ? (
                                    <img src={it.image} alt="" className="w-full h-full object-contain" />
                                  ) : (
                                    <Package className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <input
                                  value={it.itemName || ''}
                                  onChange={(e) => changeItem(idx, { itemName: e.target.value })}
                                  placeholder="Item name"
                                  className="min-w-[120px] w-full px-2 py-1 border border-transparent hover:border-slate-200 focus:border-[#16477A] rounded-md font-semibold text-slate-900 outline-none bg-transparent"
                                />
                              </div>
                            </td>
                            <td className="py-2 px-2">
                              <input
                                value={it.itemCode || ''}
                                onChange={(e) => changeItem(idx, { itemCode: e.target.value })}
                                placeholder="SKU"
                                className="w-24 px-1.5 py-1 border border-transparent hover:border-slate-200 focus:border-[#16477A] rounded-md font-mono text-[11px] text-slate-600 outline-none bg-transparent"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <StockBadge stock={it.stock} qty={num(it.quantity)} />
                            </td>
                            <td className="py-2 px-2">
                              <div className="flex items-center justify-center border border-slate-200 rounded-lg w-fit mx-auto">
                                <button
                                  type="button"
                                  onClick={() => changeItem(idx, { quantity: Math.max(1, num(it.quantity) - 1) })}
                                  className="px-2 py-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={it.quantity}
                                  onChange={(e) => changeItem(idx, { quantity: e.target.value })}
                                  className="w-10 text-center font-bold text-slate-900 outline-none bg-transparent [appearance:textfield]"
                                />
                                <button
                                  type="button"
                                  onClick={() => changeItem(idx, { quantity: num(it.quantity) + 1 })}
                                  className="px-2 py-1 text-slate-600 hover:bg-slate-50 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-2 px-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={it.price}
                                onChange={(e) => changeItem(idx, { price: e.target.value })}
                                className="w-20 px-2 py-1 border border-slate-200 focus:border-[#16477A] rounded-md text-right font-mono text-slate-900 outline-none"
                              />
                            </td>
                            <td className="py-2 px-2 text-right font-mono text-slate-600">{fmt2(lineVat)}</td>
                            <td className="py-2 px-2 text-right font-mono font-bold text-slate-900">{fmt2(amt + lineVat)}</td>
                            <td className="py-2 px-2">
                              <button
                                type="button"
                                onClick={() => removeItem(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="Remove item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {items.length > 0 && (
                <p className="text-[10px] text-slate-500 px-1">
                  Line Total includes VAT. The invoice PDF lists items before VAT and adds VAT once at the bottom.
                </p>
              )}
            </div>
          </div>

          {/* Invoice Calculation */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden w-full max-w-lg ml-auto 2xl:max-w-none">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#EAF0FA] border-b border-slate-200">
              <Calculator className="w-4 h-4 text-[#011635]" />
              <span className="text-sm font-extrabold text-[#011635]">Invoice Calculation</span>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Subtotal</span>
                {items.length > 0 ? (
                  <span className="font-mono font-bold text-slate-900">{fmtAED(totals.subtotal)}</span>
                ) : (
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    placeholder="0.00"
                    onChange={(e) => update({ amount: e.target.value })}
                    className="w-32 px-2 py-1.5 border border-slate-200 rounded-md text-right font-mono outline-none focus:border-[#16477A]"
                    title="With no items, enter the invoice amount before VAT"
                  />
                )}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Discount</span>
                <div className="flex items-center gap-2">
                  <div className="flex border border-slate-200 rounded-md overflow-hidden">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.discountValue ?? ''}
                      placeholder="0.00"
                      onChange={(e) => update({ discountValue: e.target.value })}
                      className="w-20 px-2 py-1.5 text-right font-mono outline-none"
                    />
                    <select
                      value={form.discountType || 'AED'}
                      onChange={(e) => update({ discountType: e.target.value })}
                      className="px-1.5 bg-slate-50 border-l border-slate-200 outline-none cursor-pointer"
                    >
                      <option value="%">%</option>
                      <option value="AED">AED</option>
                    </select>
                  </div>
                  <span className="w-24 text-right font-mono font-bold text-slate-900">− {fmt2(totals.discountAmt)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Adjustment</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    value={form.adjustment ?? ''}
                    placeholder="0.00"
                    onChange={(e) => update({ adjustment: e.target.value })}
                    className="w-[7.4rem] px-2 py-1.5 border border-slate-200 rounded-md text-right font-mono outline-none focus:border-[#16477A]"
                  />
                  <span className="w-24 text-right font-mono font-bold text-slate-900">{fmt2(totals.adjustment)}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Advance Paid</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.advancePaid ?? ''}
                    placeholder="0.00"
                    onChange={(e) => update({ advancePaid: e.target.value })}
                    className="w-[7.4rem] px-2 py-1.5 border border-slate-200 rounded-md text-right font-mono outline-none focus:border-[#16477A]"
                  />
                  <span className="w-24 text-right font-mono font-bold text-slate-900">{fmt2(totals.advancePaid)}</span>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-3 flex items-center justify-between">
                <span className="font-semibold text-slate-700">VAT ({vatLabel})</span>
                <span className="font-mono font-bold text-slate-900">{fmtAED(totals.vat)}</span>
              </div>
              <div className="rounded-xl bg-[#011635] text-white px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-bold">Grand Total (AED)</span>
                <span className="text-lg font-extrabold font-mono">{fmtAED(totals.total)}</span>
              </div>
              {totals.advancePaid > 0 && (
                <div className="flex items-center justify-between text-slate-700">
                  <span className="font-semibold">Balance Due</span>
                  <span className="font-mono font-bold">{fmtAED(totals.balance)}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Additional details (linked order, LPO, reference, notes) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-left cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-[#011635]" />
            <span className="text-sm font-extrabold text-[#011635]">Additional Details</span>
            <span className="text-[10px] text-slate-500 font-medium">Linked order, LPO, reference, notes</span>
            {showMore ? <ChevronUp className="w-4 h-4 ml-auto text-slate-500" /> : <ChevronDown className="w-4 h-4 ml-auto text-slate-500" />}
          </button>
          {showMore && (
            <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-slate-100 pt-3">
              <div className="md:col-span-2">
                <label className={labelCls}>Opportunity / Order / Quotation</label>
                <select
                  value={form.opportunityOrder || ''}
                  onChange={(e) => onOrderSelect?.(e.target.value)}
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value="">None (fill items manually)</option>
                  {form.opportunityOrder &&
                    ![...orderGroups.orders, ...orderGroups.quotations, ...orderGroups.opportunities].some((o) => o.value === form.opportunityOrder) && (
                      <option value={form.opportunityOrder}>{form.opportunityOrder}</option>
                    )}
                  {orderGroups.orders.length > 0 && (
                    <optgroup label="Sales Orders">
                      {orderGroups.orders.map((o) => <option key={`o-${o.value}`} value={o.value}>{o.label}</option>)}
                    </optgroup>
                  )}
                  {orderGroups.quotations.length > 0 && (
                    <optgroup label="Quotations">
                      {orderGroups.quotations.map((o) => <option key={`q-${o.value}`} value={o.value}>{o.label}</option>)}
                    </optgroup>
                  )}
                  {orderGroups.opportunities.length > 0 && (
                    <optgroup label="Opportunities">
                      {orderGroups.opportunities.map((o) => <option key={`p-${o.value}`} value={o.value}>{o.label}</option>)}
                    </optgroup>
                  )}
                </select>
              </div>
              <div>
                <label className={labelCls}>Invoice Type</label>
                <select
                  value={form.invoiceType || 'Standard Tax Invoice'}
                  onChange={(e) => update({ invoiceType: e.target.value })}
                  className={`${inputCls} cursor-pointer`}
                >
                  <option>Standard Tax Invoice</option>
                  <option>Simplified Tax Invoice</option>
                  <option>Proforma Invoice</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>LPO Number</label>
                <input value={form.lpoNumber || ''} onChange={(e) => update({ lpoNumber: e.target.value })} className={inputCls} placeholder="Enter LPO number" />
              </div>
              <div>
                <label className={labelCls}>LPO Date</label>
                <input
                  type="date"
                  value={ddmmyyyyToIso(form.lpoDate)}
                  onChange={(e) => update({ lpoDate: isoToDdmmyyyy(e.target.value) })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Reference Number</label>
                <input value={form.referenceNumber || ''} onChange={(e) => update({ referenceNumber: e.target.value })} className={inputCls} placeholder="Enter reference number" />
              </div>
              <div className="md:col-span-3">
                <label className={labelCls}>Description / Notes</label>
                <textarea
                  rows={2}
                  value={form.description || ''}
                  onChange={(e) => update({ description: e.target.value })}
                  className={`${inputCls} resize-y`}
                  placeholder="Optional notes for this invoice"
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-bold rounded-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white font-bold rounded-lg flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4" />
            {isSubmitting ? 'Saving…' : isEditing ? 'Update Invoice' : 'Save Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
