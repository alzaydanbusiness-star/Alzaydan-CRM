import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Contact,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  ArrowLeft,
  ChevronRight,
  User,
  Phone,
  Mail,
  MapPin,
  Hash,
  Boxes,
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getStoredSuppliers,
  getStoredInventory,
  getStoredCategories,
  deleteInventorySupplier,
  syncInventoryFromD1
} from '../../../utils/inventoryStorage';
import SupplierFormPage from './SupplierFormPage';

const fmtAed = (n) =>
  `AED ${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const primaryBtn =
  'px-4 py-2.5 rounded-xl bg-[#003579] hover:bg-[#002B66] text-white text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-sm hover:shadow';
const editBtn =
  'px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 transition-all font-semibold flex items-center gap-1 cursor-pointer text-[11px]';
const deleteBtn =
  'px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 transition-all font-semibold flex items-center gap-1 cursor-pointer text-[11px]';
const viewBtn =
  'p-1.5 rounded-lg border bg-slate-100 hover:bg-[#003579] text-slate-600 hover:text-white border-slate-200 transition cursor-pointer shadow-2xs';

function TabSwitcher({ activeTab, setActiveTab, count }) {
  const tabs = [
    { key: 'Supplier', label: 'Suppliers', icon: Building2 },
    { key: 'Contact', label: 'Contact List', icon: Contact }
  ];
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200">
      {tabs.map((t) => {
        const Icon = t.icon;
        const active = activeTab === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              active ? 'bg-white text-[#003579] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
            {t.key === 'Supplier' && (
              <span
                className={`text-[10px] px-1.5 rounded-md ${
                  active ? 'bg-blue-50 text-blue-700' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function DetailItem({ icon: Icon, label, value, mono = false }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
        <div className={`text-xs font-semibold text-slate-800 break-words whitespace-pre-line ${mono ? 'font-mono' : ''}`}>
          {value || '—'}
        </div>
      </div>
    </div>
  );
}

function SearchBar({ value, onChange, placeholder }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-9 pl-9 pr-3 bg-slate-50/60 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:bg-white"
        />
      </div>
    </div>
  );
}

export default function SupplierManager({ activeTab = 'Supplier', setActiveTab }) {
  const [suppliers, setSuppliers] = useState(() => getStoredSuppliers());
  const [products, setProducts] = useState(() => getStoredInventory());
  const [categories, setCategories] = useState(() => getStoredCategories());

  const [search, setSearch] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  // Full-page Add/Edit Supplier: null = closed, {} = new supplier, otherwise the supplier being edited
  const [formSupplier, setFormSupplier] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);

  const refresh = () => {
    setSuppliers(getStoredSuppliers());
    setProducts(getStoredInventory());
    setCategories(getStoredCategories());
  };

  useEffect(() => {
    syncInventoryFromD1().then(refresh).catch(() => {});
    window.addEventListener('alzaydan_inventory_updated', refresh);
    return () => window.removeEventListener('alzaydan_inventory_updated', refresh);
  }, []);

  const productsBySupplier = useMemo(() => {
    const map = {};
    products.forEach((p) => {
      if (!p.supplier_id) return;
      (map[p.supplier_id] = map[p.supplier_id] || []).push(p);
    });
    return map;
  }, [products]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) =>
      [s.name, s.address, s.phone, s.contact_person, s.email, s.trn].some((v) => (v || '').toLowerCase().includes(q))
    );
  }, [suppliers, search]);

  const selectedSupplier = selectedSupplierId ? suppliers.find((s) => s.id === selectedSupplierId) : null;

  const switchTab = (t) => {
    setSelectedSupplierId(null);
    setFormSupplier(null);
    setActiveTab?.(t);
  };

  const openSupplier = (id) => {
    setSelectedSupplierId(id);
    setActiveTab?.('Supplier');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openSupplierForm = (supplier) => {
    setFormSupplier({ ...supplier });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmDelete = () => {
    const s = deleteCandidate;
    if (!s) return;
    deleteInventorySupplier(s.id);
    if (selectedSupplierId === s.id) setSelectedSupplierId(null);
    setDeleteCandidate(null);
    refresh();
    toast.success(`Supplier "${s.name}" deleted`);
  };

  const deleteModal = deleteCandidate && (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full border border-slate-200 shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs">
        <div className="flex items-center gap-3 text-rose-600">
          <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Delete Supplier?</h3>
            <p className="text-slate-500 text-[11px]">This action cannot be undone.</p>
          </div>
        </div>
        <p className="text-slate-600 leading-relaxed">
          Are you sure you want to delete <strong className="text-slate-900">"{deleteCandidate.name}"</strong>?
          {(productsBySupplier[deleteCandidate.id] || []).length > 0 && (
            <>
              {' '}
              {(productsBySupplier[deleteCandidate.id] || []).length} product(s) will stay in inventory but without a
              supplier.
            </>
          )}
        </p>
        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteCandidate(null)}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs transition cursor-pointer"
          >
            Delete Supplier
          </button>
        </div>
      </div>
    </div>
  );

  const pageHeader = (title, subtitle, action) => (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#003579] border border-blue-100 flex items-center justify-center">
            {activeTab === 'Contact' ? <Contact className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <TabSwitcher activeTab={activeTab} setActiveTab={switchTab} count={suppliers.length} />
          {action}
        </div>
      </div>
    </div>
  );

  const addSupplierButton = (
    <button type="button" onClick={() => openSupplierForm({})} className={primaryBtn}>
      <Plus className="w-4 h-4" />
      <span>Add Supplier</span>
    </button>
  );

  const emptyRow = (colSpan) => (
    <tr>
      <td colSpan={colSpan} className="py-12 text-center text-slate-400">
        <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-2 stroke-1" />
        <div className="font-bold text-slate-700 text-sm">No suppliers found</div>
        <div className="text-xs mt-0.5">
          {suppliers.length === 0 ? 'Click "Add Supplier" to add your first supplier' : 'Try clearing your search'}
        </div>
      </td>
    </tr>
  );

  const tableFooter = (
    <div className="p-4 bg-slate-50/50 border-t border-slate-100 text-xs text-slate-500">
      Showing <strong className="text-slate-700">{filteredSuppliers.length}</strong> of{' '}
      <strong className="text-slate-700">{suppliers.length}</strong> suppliers
    </div>
  );

  // =========================================================================
  // FULL-PAGE ADD / EDIT SUPPLIER
  // =========================================================================
  if (formSupplier) {
    return (
      <SupplierFormPage
        key={formSupplier.id || 'new'}
        supplier={formSupplier.id ? formSupplier : null}
        suppliers={suppliers}
        products={products}
        categories={categories}
        onCancel={() => setFormSupplier(null)}
        onSaved={(saved) => {
          setFormSupplier(null);
          refresh();
          openSupplier(saved.id);
        }}
      />
    );
  }

  // =========================================================================
  // SUPPLIER DETAIL VIEW
  // =========================================================================
  if (activeTab === 'Supplier' && selectedSupplier) {
    const s = selectedSupplier;
    const supplierProducts = productsBySupplier[s.id] || [];
    const stockValue = supplierProducts.reduce(
      (sum, p) => sum + ((p.purchase_price || 0) + (p.shipping_cost || 0)) * (p.quantity || 0),
      0
    );

    return (
      <div className="space-y-6 animate-in fade-in duration-200 pb-12">
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedSupplierId(null)}
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer border border-slate-200 shrink-0"
                title="Back to Suppliers"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Suppliers</span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-bold text-blue-700">Supplier Details</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#002B66] tracking-tight mt-0.5 truncate">
                  {s.name}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => openSupplierForm(s)}
                className="px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Edit2 className="w-4 h-4" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteCandidate(s)}
                className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs space-y-5">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm border-b border-slate-100 pb-3">
            <Building2 className="w-4 h-4 text-blue-600" />
            <span>Supplier Details</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <DetailItem icon={MapPin} label="Location" value={s.address} />
            <DetailItem icon={Phone} label="Mobile" value={s.phone} />
            <DetailItem icon={User} label="Contact Person" value={s.contact_person} />
            <DetailItem icon={Mail} label="Email" value={s.email} />
            <DetailItem icon={Hash} label="TRN / VAT" value={s.trn} mono />
          </div>
          {s.notes && (
            <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 whitespace-pre-line">
              {s.notes}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 max-w-md">
            {[
              ['Products', supplierProducts.length],
              ['Stock Value', fmtAed(stockValue)]
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
                <div className="text-xs font-extrabold text-slate-900 mt-0.5 truncate">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
              <Boxes className="w-4 h-4 text-blue-600" />
              <span>Products from this Supplier ({supplierProducts.length})</span>
            </div>
            <button
              type="button"
              onClick={() => openSupplierForm(s)}
              className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3 stroke-[2.5]" />
              <span>Add / Remove Products</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4 text-center w-12">#</th>
                  <th className="py-3 px-4">Product Code</th>
                  <th className="py-3 px-4 min-w-[220px]">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Purchase Price</th>
                  <th className="py-3 px-4 text-right">Selling Price</th>
                  <th className="py-3 px-4 text-center">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {supplierProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No products linked yet. Click "Add / Remove Products" to pick them.
                    </td>
                  </tr>
                ) : (
                  supplierProducts.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 text-center text-slate-400">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {p.product_code}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">{p.product_name}</td>
                      <td className="py-3 px-4">
                        {categories.find((c) => c.id === p.category_id)?.name || p.category_id}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{fmtAed(p.purchase_price)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">{fmtAed(p.selling_price)}</td>
                      <td className="py-3 px-4 text-center font-bold">
                        {p.quantity} <span className="text-[10px] text-slate-500">{p.unit}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        {deleteModal}
      </div>
    );
  }

  // =========================================================================
  // CONTACT LIST: supplier name, location and mobile only
  // =========================================================================
  if (activeTab === 'Contact') {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {pageHeader('Supplier Contact List', 'Quick list of every supplier with their location and mobile number.', addSupplierButton)}
        <SearchBar value={search} onChange={setSearch} placeholder="Search by supplier name, location, or mobile..." />
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4 text-center w-12">#</th>
                  <th className="py-3 px-4 min-w-[220px]">Supplier Name</th>
                  <th className="py-3 px-4 min-w-[220px]">Location</th>
                  <th className="py-3 px-4">Mobile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredSuppliers.length === 0
                  ? emptyRow(4)
                  : filteredSuppliers.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 cursor-pointer" onClick={() => openSupplier(s.id)}>
                        <td className="py-3.5 px-4 text-center text-slate-400">{String(idx + 1).padStart(2, '0')}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">{s.name}</td>
                        <td className="py-3.5 px-4">
                          {s.address ? (
                            <span className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {s.address}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {s.phone ? (
                            <a
                              href={`tel:${s.phone.replace(/\s+/g, '')}`}
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1.5 font-semibold text-blue-700 hover:underline"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              {s.phone}
                            </a>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
          {tableFooter}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUPPLIERS LIST
  // =========================================================================
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {pageHeader(
        'Suppliers',
        'Supplier companies, their details, and the inventory products you buy from them.',
        addSupplierButton
      )}
      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search by supplier name, location, mobile, contact person, email, or TRN..."
      />
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-600">
              <tr>
                <th className="py-3 px-4 text-center w-12">#</th>
                <th className="py-3 px-4 min-w-[200px]">Supplier</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Mobile</th>
                <th className="py-3 px-4">TRN</th>
                <th className="py-3 px-4 text-center">Products</th>
                <th className="py-3 px-4 text-center min-w-[170px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredSuppliers.length === 0
                ? emptyRow(7)
                : filteredSuppliers.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 cursor-pointer" onClick={() => openSupplier(s.id)}>
                      <td className="py-3 px-4 text-center text-slate-400">{String(idx + 1).padStart(2, '0')}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{s.name}</div>
                        {s.contact_person && <div className="text-[11px] text-slate-500 mt-0.5">{s.contact_person}</div>}
                      </td>
                      <td className="py-3 px-4">{s.address || '—'}</td>
                      <td className="py-3 px-4">{s.phone || '—'}</td>
                      <td className="py-3 px-4 font-mono">{s.trn || '—'}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-block min-w-[28px] px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          {(productsBySupplier[s.id] || []).length}
                        </span>
                      </td>
                      <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <button type="button" onClick={() => openSupplier(s.id)} className={viewBtn} title="View supplier">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => openSupplierForm(s)} className={editBtn}>
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button type="button" onClick={() => setDeleteCandidate(s)} className={deleteBtn}>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        {tableFooter}
      </div>
      {deleteModal}
    </div>
  );
}
