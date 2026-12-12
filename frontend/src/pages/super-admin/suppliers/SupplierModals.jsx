import React from 'react';
import { Building2, Contact, X, Check } from 'lucide-react';
import { toast } from 'sonner';
import { saveInventorySupplier, saveSupplierContact } from '../../../utils/inventoryStorage';

export const EMPTY_SUPPLIER = {
  name: '',
  contact_person: '',
  phone: '',
  email: '',
  address: '',
  trn: '',
  notes: ''
};

export const EMPTY_SUPPLIER_CONTACT = {
  supplier_id: '',
  name: '',
  role: '',
  phone: '',
  email: '',
  notes: '',
  is_primary: false
};

const SUPPLIER_FIELDS = [
  { key: 'name', label: 'Supplier / Company Name', placeholder: 'e.g. Gulf Trading LLC', required: true, full: true },
  { key: 'contact_person', label: 'Main Contact Person', placeholder: 'e.g. Ahmed Khan' },
  { key: 'phone', label: 'Phone / Mobile', placeholder: 'e.g. +971 50 123 4567' },
  { key: 'email', label: 'Email', placeholder: 'e.g. sales@supplier.com', type: 'email' },
  { key: 'trn', label: 'TRN / VAT Number', placeholder: 'e.g. 100123456700003' },
  { key: 'address', label: 'Address', placeholder: 'Street, area, city, country', full: true, multiline: true },
  { key: 'notes', label: 'Notes', placeholder: 'Payment terms, lead time, bank details...', full: true, multiline: true }
];

const CONTACT_FIELDS = [
  { key: 'name', label: 'Contact Name', placeholder: 'e.g. Sara Ali', required: true },
  { key: 'role', label: 'Role / Designation', placeholder: 'e.g. Sales Manager' },
  { key: 'phone', label: 'Phone / Mobile', placeholder: 'e.g. +971 55 999 0000' },
  { key: 'email', label: 'Email', placeholder: 'e.g. sara@supplier.com', type: 'email' },
  { key: 'notes', label: 'Notes', placeholder: 'Working hours, WhatsApp, extension...', full: true, multiline: true }
];

const EMAIL_RE = /^\S+@\S+\.\S+$/;

const inputCls =
  'w-full h-10 px-3.5 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all';
const textareaCls =
  'w-full p-3 bg-slate-50/50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all resize-none';

function ModalShell({ icon: Icon, title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
        <div className="p-4 bg-[#003579] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-blue-200" />
            <h3 className="font-bold text-sm">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FieldGrid({ fields, draft, setDraft }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((f) => (
        <div key={f.key} className={`space-y-1.5 ${f.full ? 'sm:col-span-2' : ''}`}>
          <label className="font-bold text-slate-700 flex items-center gap-1">
            <span>{f.label}</span>
            {f.required && <span className="text-red-500">*</span>}
          </label>
          {f.multiline ? (
            <textarea
              rows={2}
              placeholder={f.placeholder}
              value={draft[f.key] || ''}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className={textareaCls}
            />
          ) : (
            <input
              type={f.type || 'text'}
              placeholder={f.placeholder}
              autoFocus={f.key === 'name'}
              value={draft[f.key] || ''}
              onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
              className={inputCls}
              required={f.required}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function ModalActions({ onCancel, label }) {
  return (
    <div className="pt-2 flex items-center justify-end gap-2.5">
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold rounded-lg text-xs transition cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        className="px-5 py-2 bg-[#003579] hover:bg-[#002B66] text-white font-bold rounded-lg text-xs transition cursor-pointer flex items-center gap-1.5"
      >
        <Check className="w-4 h-4" />
        <span>{label}</span>
      </button>
    </div>
  );
}

// Add / edit a supplier. `draft` is null when closed; a draft without id creates a new supplier.
export function SupplierFormModal({ draft, setDraft, onSaved }) {
  if (!draft) return null;
  const close = () => setDraft(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.name?.trim()) {
      toast.error('Please enter the supplier name');
      return;
    }
    if (draft.email && !EMAIL_RE.test(draft.email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }
    const isNew = !draft.id;
    const saved = saveInventorySupplier(draft);
    if (!saved) return;
    setDraft(null);
    toast.success(isNew ? `Supplier "${saved.name}" added` : `Supplier "${saved.name}" updated`);
    onSaved?.(saved, isNew);
  };

  return (
    <ModalShell icon={Building2} title={draft.id ? 'Edit Supplier' : 'Add New Supplier'} onClose={close}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto">
        <FieldGrid fields={SUPPLIER_FIELDS} draft={draft} setDraft={setDraft} />
        <ModalActions onCancel={close} label={draft.id ? 'Update Supplier' : 'Save Supplier'} />
      </form>
    </ModalShell>
  );
}

// Add / edit a supplier contact person. Pass lockSupplier to hide the supplier picker.
export function SupplierContactFormModal({ draft, setDraft, suppliers, lockSupplier = false, onSaved }) {
  if (!draft) return null;
  const close = () => setDraft(null);
  const lockedSupplier = lockSupplier ? suppliers.find((s) => s.id === draft.supplier_id) : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!draft.supplier_id) {
      toast.error('Please choose the supplier for this contact');
      return;
    }
    if (!draft.name?.trim()) {
      toast.error('Please enter the contact name');
      return;
    }
    if (draft.email && !EMAIL_RE.test(draft.email.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }
    const isNew = !draft.id;
    const saved = saveSupplierContact(draft);
    if (!saved) return;
    setDraft(null);
    toast.success(isNew ? `Contact "${saved.name}" added` : `Contact "${saved.name}" updated`);
    onSaved?.(saved, isNew);
  };

  return (
    <ModalShell icon={Contact} title={draft.id ? 'Edit Contact' : 'Add New Contact'} onClose={close}>
      <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs overflow-y-auto">
        <div className="space-y-1.5">
          <label className="font-bold text-slate-700 flex items-center gap-1">
            <span>Supplier</span>
            <span className="text-red-500">*</span>
          </label>
          {lockedSupplier ? (
            <div className="h-10 px-3.5 flex items-center bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
              {lockedSupplier.name}
            </div>
          ) : (
            <select
              value={draft.supplier_id}
              onChange={(e) => setDraft({ ...draft, supplier_id: e.target.value })}
              className={`${inputCls} cursor-pointer`}
              required
            >
              <option value="">— Choose supplier —</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <FieldGrid fields={CONTACT_FIELDS} draft={draft} setDraft={setDraft} />
        <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={!!draft.is_primary}
            onChange={(e) => setDraft({ ...draft, is_primary: e.target.checked })}
            className="w-4 h-4 accent-[#003579]"
          />
          <span>Primary contact for this supplier</span>
        </label>
        <ModalActions onCancel={close} label={draft.id ? 'Update Contact' : 'Save Contact'} />
      </form>
    </ModalShell>
  );
}
