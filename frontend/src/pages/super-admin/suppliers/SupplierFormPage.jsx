import React, { useState, useMemo } from 'react';
import {
  Building2,
  Contact,
  Boxes,
  ArrowLeft,
  ChevronRight,
  Check,
  X,
  Plus,
  Trash2,
  Search,
  Star
} from 'lucide-react';
import { toast } from 'sonner';
import {
  saveInventorySupplier,
  saveSupplierContact,
  deleteSupplierContact,
  updateInventoryProduct
} from '../../../utils/inventoryStorage';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const inputCls =
  'w-full h-10 px-3.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all';
const smallInputCls =
  'w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all';

const DETAIL_FIELDS = [
  { key: 'name', label: 'Supplier / Company Name', placeholder: 'e.g. Gulf Trading LLC', required: true, full: true },
  { key: 'contact_person', label: 'Main Contact Person', placeholder: 'e.g. Ahmed Khan' },
  { key: 'phone', label: 'Phone / Mobile', placeholder: 'e.g. +971 50 123 4567' },
  { key: 'email', label: 'Email', placeholder: 'e.g. sales@supplier.com', type: 'email' },
  { key: 'trn', label: 'TRN / VAT Number', placeholder: 'e.g. 100123456700003' },
  { key: 'address', label: 'Address', placeholder: 'Street, area, city, country', full: true, multiline: true },
  { key: 'notes', label: 'Notes', placeholder: 'Payment terms, lead time, bank details...', full: true, multiline: true }
];

let tempIdCounter = 0;
const newContactRow = () => ({
  _key: `new-${Date.now()}-${tempIdCounter++}`,
  name: '',
  role: '',
  phone: '',
  email: '',
  is_primary: false
});

/**
 * Full-page Add / Edit Supplier.
 * Lets the user fill in supplier details, its contact people, and tick which
 * inventory products are bought from this supplier.
 */
export default function SupplierFormPage({ supplier, suppliers, contacts, products, categories, onCancel, onSaved }) {
  const isEdit = !!supplier?.id;

  const [details, setDetails] = useState(() => ({
    name: supplier?.name || '',
    contact_person: supplier?.contact_person || '',
    phone: supplier?.phone || '',
    email: supplier?.email || '',
    trn: supplier?.trn || '',
    address: supplier?.address || '',
    notes: supplier?.notes || ''
  }));

  const initialContacts = useMemo(
    () => (isEdit ? contacts.filter((c) => c.supplier_id === supplier.id) : []),
    // Only computed once for the form's starting state
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [contactRows, setContactRows] = useState(() =>
    initialContacts.map((c) => ({ ...c, _key: c.id }))
  );

  const initialProductIds = useMemo(
    () => new Set(isEdit ? products.filter((p) => p.supplier_id === supplier.id).map((p) => String(p.id)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [selectedProductIds, setSelectedProductIds] = useState(() => new Set(initialProductIds));
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState('ALL'); // ALL | SELECTED | UNASSIGNED

  const supplierNameById = useMemo(() => {
    const map = {};
    suppliers.forEach((s) => {
      map[s.id] = s.name;
    });
    return map;
  }, [suppliers]);

  const visibleProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const id = String(p.id);
      if (productFilter === 'SELECTED' && !selectedProductIds.has(id)) return false;
      if (productFilter === 'UNASSIGNED' && (p.supplier_id || selectedProductIds.has(id))) return false;
      if (!q) return true;
      return [p.product_name, p.product_code, p.description].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [products, productSearch, productFilter, selectedProductIds]);

  const toggleProduct = (id) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const setAllVisible = (checked) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      visibleProducts.forEach((p) => {
        if (checked) next.add(String(p.id));
        else next.delete(String(p.id));
      });
      return next;
    });
  };

  const updateContactRow = (key, field, value) => {
    setContactRows((rows) =>
      rows.map((r) => {
        if (field === 'is_primary' && value) {
          return { ...r, is_primary: r._key === key };
        }
        return r._key === key ? { ...r, [field]: value } : r;
      })
    );
  };

  const handleSave = (e) => {
    e?.preventDefault();
    if (!details.name.trim()) {
      toast.error('Please enter the supplier name');
      return;
    }
    if (details.email && !EMAIL_RE.test(details.email.trim())) {
      toast.error('Please enter a valid supplier email address');
      return;
    }
    const filledContacts = contactRows.filter(
      (r) => r.name.trim() || r.phone.trim() || r.email.trim() || r.role.trim()
    );
    if (filledContacts.some((r) => !r.name.trim())) {
      toast.error('Every contact needs a name (or remove the empty row)');
      return;
    }
    if (filledContacts.some((r) => r.email && !EMAIL_RE.test(r.email.trim()))) {
      toast.error('Please enter a valid email for each contact');
      return;
    }

    // 1. Supplier
    const saved = saveInventorySupplier({ ...details, id: supplier?.id });
    if (!saved) return;

    // 2. Contacts: upsert kept rows, delete removed ones
    const keptIds = new Set();
    const savedContacts = filledContacts.map((r) => {
      const c = saveSupplierContact({
        id: r.id,
        supplier_id: saved.id,
        name: r.name,
        role: r.role,
        phone: r.phone,
        email: r.email,
        notes: r.notes,
        is_primary: r.is_primary
      });
      if (c) keptIds.add(c.id);
      return c;
    });
    initialContacts.forEach((c) => {
      if (!keptIds.has(c.id)) deleteSupplierContact(c.id);
    });

    // 3. Products: link ticked ones to this supplier, unlink unticked ones
    const primaryContactId = savedContacts.find((c) => c?.is_primary)?.id || '';
    let linked = 0;
    let unlinked = 0;
    products.forEach((p) => {
      const id = String(p.id);
      const shouldLink = selectedProductIds.has(id);
      if (shouldLink && p.supplier_id !== saved.id) {
        updateInventoryProduct(p.id, { supplier_id: saved.id, supplier_contact_id: primaryContactId });
        linked += 1;
      } else if (shouldLink && p.supplier_contact_id && !keptIds.has(p.supplier_contact_id)) {
        // Its contact was removed from this supplier
        updateInventoryProduct(p.id, { supplier_contact_id: primaryContactId });
      } else if (!shouldLink && p.supplier_id === saved.id) {
        updateInventoryProduct(p.id, { supplier_id: '', supplier_contact_id: '' });
        unlinked += 1;
      }
    });

    const parts = [isEdit ? `Supplier "${saved.name}" updated` : `Supplier "${saved.name}" added`];
    if (linked) parts.push(`${linked} product(s) linked`);
    if (unlinked) parts.push(`${unlinked} unlinked`);
    toast.success(parts.join(' · '));
    onSaved?.(saved);
  };

  const allVisibleSelected =
    visibleProducts.length > 0 && visibleProducts.every((p) => selectedProductIds.has(String(p.id)));

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-12">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer border border-slate-200"
              title="Back to Suppliers"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">Suppliers</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-bold text-blue-700">{isEdit ? 'Edit Supplier' : 'Add New Supplier'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#002B66] tracking-tight mt-0.5">
                {isEdit ? `Edit Supplier: ${supplier.name}` : 'Add New Supplier'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Enter the supplier's details and contact people, and tick the inventory products you buy from them.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <X className="w-4 h-4 text-slate-500" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-[#003579] hover:bg-[#002B66] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-sm hover:shadow"
            >
              <Check className="w-4 h-4" />
              <span>{isEdit ? 'Update Supplier' : 'Save Supplier'}</span>
            </button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Supplier details */}
          <div className="xl:col-span-5 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>Supplier Details</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">Required fields marked with *</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {DETAIL_FIELDS.map((f) => (
                <div key={f.key} className={`space-y-1.5 ${f.full ? 'sm:col-span-2' : ''}`}>
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <span>{f.label}</span>
                    {f.required && <span className="text-red-500">*</span>}
                  </label>
                  {f.multiline ? (
                    <textarea
                      rows={3}
                      placeholder={f.placeholder}
                      value={details[f.key]}
                      onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
                      className="w-full p-3 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all resize-none"
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      placeholder={f.placeholder}
                      autoFocus={f.key === 'name' && !isEdit}
                      value={details[f.key]}
                      onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
                      className={inputCls}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contacts */}
          <div className="xl:col-span-7 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Contact className="w-4 h-4 text-blue-600" />
                <span>Contact People ({contactRows.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setContactRows((rows) => [...rows, newContactRow()])}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-800 transition flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" />
                <span>Add Contact</span>
              </button>
            </div>
            {contactRows.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                <Contact className="w-8 h-8 mx-auto text-slate-300 mb-2 stroke-1" />
                No contact people yet.{' '}
                <button
                  type="button"
                  onClick={() => setContactRows([newContactRow()])}
                  className="font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Add a contact
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {contactRows.map((r, idx) => (
                  <div key={r._key} className="rounded-xl border border-slate-200 bg-slate-50/40 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-500">Contact {idx + 1}</span>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={!!r.is_primary}
                            onChange={(e) => updateContactRow(r._key, 'is_primary', e.target.checked)}
                            className="w-3.5 h-3.5 accent-[#003579]"
                          />
                          <Star className="w-3 h-3 text-amber-500" />
                          <span>Primary</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setContactRows((rows) => rows.filter((x) => x._key !== r._key))}
                          className="text-[11px] text-rose-600 hover:text-rose-800 font-bold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        placeholder="Name *"
                        value={r.name}
                        onChange={(e) => updateContactRow(r._key, 'name', e.target.value)}
                        className={smallInputCls}
                      />
                      <input
                        placeholder="Role (e.g. Sales Manager)"
                        value={r.role}
                        onChange={(e) => updateContactRow(r._key, 'role', e.target.value)}
                        className={smallInputCls}
                      />
                      <input
                        placeholder="Phone"
                        value={r.phone}
                        onChange={(e) => updateContactRow(r._key, 'phone', e.target.value)}
                        className={smallInputCls}
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={r.email}
                        onChange={(e) => updateContactRow(r._key, 'email', e.target.value)}
                        className={smallInputCls}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Products from this supplier */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Boxes className="w-4 h-4 text-blue-600" />
                <span>Products from this Supplier</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedProductIds.size} selected
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Tick every inventory product you buy from this supplier. A product can belong to one supplier.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="h-9 pl-8 pr-3 w-56 bg-slate-50/60 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:bg-white"
                />
              </div>
              <select
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="h-9 px-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-blue-500 cursor-pointer"
              >
                <option value="ALL">All products</option>
                <option value="SELECTED">Selected only</option>
                <option value="UNASSIGNED">No supplier yet</option>
              </select>
            </div>
          </div>
          <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200/80 bg-slate-50 text-[11px] font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={(e) => setAllVisible(e.target.checked)}
                      className="w-4 h-4 accent-[#003579] cursor-pointer"
                      title="Select all shown"
                    />
                  </th>
                  <th className="py-3 px-4">Product Code</th>
                  <th className="py-3 px-4 min-w-[220px]">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Current Supplier</th>
                  <th className="py-3 px-4 text-center">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {visibleProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      {products.length === 0 ? 'No inventory products yet.' : 'No products match this search.'}
                    </td>
                  </tr>
                ) : (
                  visibleProducts.map((p) => {
                    const id = String(p.id);
                    const checked = selectedProductIds.has(id);
                    const otherSupplier =
                      p.supplier_id && p.supplier_id !== supplier?.id ? supplierNameById[p.supplier_id] : '';
                    return (
                      <tr
                        key={id}
                        onClick={() => toggleProduct(id)}
                        className={`cursor-pointer transition-colors ${checked ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'}`}
                      >
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleProduct(id)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 accent-[#003579] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {p.product_code}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900">{p.product_name}</td>
                        <td className="py-3 px-4">
                          {categories.find((c) => c.id === p.category_id)?.name || p.category_id}
                        </td>
                        <td className="py-3 px-4">
                          {otherSupplier ? (
                            <span className={checked ? 'text-amber-700 font-semibold' : 'text-slate-600'}>
                              {otherSupplier}
                              {checked && <span className="block text-[10px]">will move to this supplier</span>}
                            </span>
                          ) : checked ? (
                            <span className="text-blue-700 font-semibold">This supplier</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-bold">
                          {p.quantity} <span className="text-[10px] text-slate-500">{p.unit}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom action bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" />
            <span>Back to Suppliers</span>
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-[#003579] hover:bg-[#002B66] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-sm hover:shadow"
          >
            <Check className="w-4 h-4" />
            <span>{isEdit ? 'Update Supplier' : 'Save Supplier'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
