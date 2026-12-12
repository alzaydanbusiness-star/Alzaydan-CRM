import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Search,
  RotateCw,
  Plus,
  Settings,
  ChevronDown,
  BookOpen,
  Edit3,
  Printer,
  Trash2,
  X,
  PackageCheck,
  User,
  Calendar,
  ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredUsers, getCurrentUserName, getLoggedInUser } from '../../../utils/userDirectory';
import CommercialDocumentPdfModal from '../../../components/CommercialDocumentPdfModal';

const todayDdMmYyyy = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

const orderNoOf = (o) => String(o?.orderNo || o?.orderNumber || '').trim();
const invoiceNoOf = (i) => String(i?.invoiceNo || i?.invoiceNumber || '').trim();

/** Next CTDN# number after the highest one already used. */
const nextDeliveryNumber = (notes) => {
  const max = (notes || []).reduce((m, n) => {
    const num = parseInt(String(n?.number || '').replace(/^\D+/, ''), 10);
    return Number.isFinite(num) && num > m ? num : m;
  }, 1093);
  return `CTDN#${max + 1}`;
};

export default function DeliveryNoteView({
  employees = [],
  customers = [],
  orders = [],
  invoices = [],
  deliveryNotes: deliveryNotesProp,
  setDeliveryNotes: setDeliveryNotesProp,
  prefillInvoice = null,
  onPrefillUsed = null,
  onViewModeChange = null
}) {
  // Filter States
  const [filterOwner, setFilterOwner] = useState('All Owners');
  const [filterOrder, setFilterOrder] = useState('Select Order');
  const [filterInvoice, setFilterInvoice] = useState('Select Invoice');
  const [filterType, setFilterType] = useState('All');
  const [filterCostUpdate, setFilterCostUpdate] = useState('All');

  // Sub-controls
  const [searchQuery, setSearchQuery] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedNoteDetail, setSelectedNoteDetail] = useState(null);
  const [pdfNote, setPdfNote] = useState(null);
  const [activeActionId, setActiveActionId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteToDelete, setNoteToDelete] = useState(null);

  // Close the Action menu on any click outside it.
  useEffect(() => {
    if (!activeActionId) return;
    const onDown = (e) => {
      if (!e.target.closest('[data-dropdown-container]')) setActiveActionId(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [activeActionId]);

  // Open the PDF with the customer's TRN and address from the customer record
  // when the note itself does not carry them. Nothing is invented.
  const openNotePdf = (note) => {
    if (!note) return;
    const key = String(note.customer || note.customerName || '').trim().toLowerCase();
    const rec = key
      ? (customers || []).find((c) => String(c.name || c.customerName || c.company || '').trim().toLowerCase() === key)
      : null;
    // Amount for the PDF: the linked tax invoice's balance due, else the note's cost.
    const num = (v) => {
      const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, ''));
      return Number.isFinite(n) ? n : null;
    };
    const inv = note.invoice ? (invoices || []).find((i) => invoiceNoOf(i) === note.invoice) : null;
    const invTotal = inv ? num(inv.rawAmount ?? inv.totalAmount ?? inv.amount ?? inv.total) : null;
    const invBalance = inv
      ? num(inv.rawBalance ?? inv.balanceDue) ?? (invTotal != null ? invTotal - (num(inv.advancePaid ?? inv.rawPaid ?? inv.paid) || 0) : null)
      : null;
    const ownTotal = num(note.totalAmount);
    const balanceDue = (ownTotal && ownTotal > 0 ? ownTotal : null) ?? invBalance ?? num(note.cost);
    setPdfNote({
      ...note,
      balanceDue,
      customerTrn: note.customerTrn || note.trn || rec?.trn || '',
      customerAddress: note.customerAddress || rec?.address || ''
    });
  };

  // Available real users from directory
  const availableUsers = useMemo(() => {
    const stored = getStoredUsers();
    if (employees && employees.length > 0) {
      const merged = [...stored];
      employees.forEach((emp) => {
        if (emp.name && !merged.some((m) => m.name.toLowerCase() === emp.name.toLowerCase())) {
          merged.push(emp);
        }
      });
      return merged;
    }
    return stored;
  }, [employees]);

  const defaultOwner = getCurrentUserName();
  // Approved By defaults to the logged-in user and their phone from the user list.
  const defaultApproverPhone = (() => {
    const me = getLoggedInUser() || {};
    const rec = availableUsers.find((u) => String(u.name || '').trim().toLowerCase() === defaultOwner.toLowerCase()) || {};
    return String(me.phone || me.mobile || rec.phone || rec.mobile || '').trim();
  })();

  const ownerOptions = useMemo(() => {
    const names = [];
    const me = getCurrentUserName();
    if (me) names.push(me);
    availableUsers.forEach((u) => {
      if (u.name && !names.includes(u.name)) names.push(u.name);
    });
    return names;
  }, [availableUsers]);

  // Delivery Notes: kept by the parent (so they survive tab switches) when it passes them in.
  const [localNotes, setLocalNotes] = useState([]);
  const deliveryNotes = Array.isArray(deliveryNotesProp) ? deliveryNotesProp : localNotes;
  const setDeliveryNotes = setDeliveryNotesProp || setLocalNotes;

  const orderOptions = useMemo(
    () => (orders || []).map((o) => ({ no: orderNoOf(o), label: [orderNoOf(o), o.customer || o.customerName].filter(Boolean).join(' - '), rec: o })).filter((o) => o.no),
    [orders]
  );
  const EMIRATES = ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al-Quwain', 'Ras Al-Khaimah', 'Fujairah'];
  const toItems = (products) =>
    (Array.isArray(products) ? products : []).map((p) => ({
      name: p.itemName || p.name || 'Item',
      code: p.itemCode || p.code || '',
      description: p.description || '',
      qty: parseFloat(p.quantity ?? p.qty) || 1,
      unit: p.uom || p.unit || 'Nos',
      rate: (() => {
        const q = parseFloat(p.quantity ?? p.qty) || 1;
        const pr = parseFloat(String(p.price ?? p.rate ?? '').replace(/[^0-9.]/g, ''));
        if (Number.isFinite(pr)) return pr;
        const tot = parseFloat(String(p.total ?? p.amount ?? '').replace(/[^0-9.]/g, ''));
        return Number.isFinite(tot) ? Math.round((tot / q) * 100) / 100 : 0;
      })()
    }));

  /** VAT % a source document charges: 0 when it is "Without VAT", otherwise its rate (5% default). */
  const vatOf = (doc) => {
    if (!doc) return 5;
    if (doc.vatType === 'Without VAT') return 0;
    const r = parseFloat(doc.vatRate ?? doc.vatPercent);
    return Number.isFinite(r) ? r : 5;
  };

  /** Copy everything a tax invoice already holds into the delivery note form. */
  const invoiceToForm = (inv0, prev) => {
    const custKey = String(inv0.customer || inv0.customerName || '').trim().toLowerCase();
    const custRec = custKey
      ? (customers || []).find((c) => String(c.name || c.customerName || c.company || '').trim().toLowerCase() === custKey)
      : null;
    const inv = {
      ...inv0,
      trn: inv0.customerTrn || inv0.trn || custRec?.trn || '',
      customerAddress: inv0.customerAddress || custRec?.address || custRec?.location || '',
      mobile: inv0.mobile || inv0.customerPhone || inv0.phone || custRec?.contactPhone || custRec?.phone || '',
      orderNo: inv0.orderNo || inv0.orderRef || inv0.opportunityOrder || ''
    };
    const emirate = EMIRATES.find((e) =>
      [inv.paymentLocation, inv.customerLocation, inv.customerAddress].some((v) => String(v || '').toLowerCase().includes(e.toLowerCase()))
    );
    const items = toItems(inv.products);
    return {
      ...prev,
      invoice: invoiceNoOf(inv),
      order: orderOptions.some((o) => o.no === (inv.orderNo || inv.referenceNumber)) ? inv.orderNo || inv.referenceNumber : prev.order,
      orderNumber: inv.orderNo || inv.referenceNumber || prev.orderNumber,
      orderName: prev.orderName || inv.name || inv.opportunity || '',
      customer: inv.customer || inv.customerName || prev.customer,
      customerTrn: inv.trn || inv.customerTrn || prev.customerTrn,
      customerAddress: inv.customerAddress || prev.customerAddress,
      location: inv.customerAddress || inv.customerLocation || prev.location,
      stateRegion: emirate || prev.stateRegion,
      contactNumber: inv.mobile || inv.contactMobile || prev.contactNumber,
      receivedBy: inv.attention || inv.contactPerson || prev.receivedBy,
      lpo: inv.lpoNumber || inv.lpo || prev.lpo,
      lpoDate: inv.lpoDate || prev.lpoDate,
      reference: inv.referenceNumber || prev.reference,
      vatRate: vatOf(inv),
      items: items.length > 0 ? items : prev.items
    };
  };

  /** Copy a sales order's customer, LPO and items into the form, keeping what is already filled. */
  const orderToForm = (rec, prev) => {
    const items = toItems(rec.products);
    return {
      ...prev,
      orderName: rec.name || rec.orderName || rec.opportunity || prev.orderName,
      customer: prev.customer || rec.customer || rec.customerName || '',
      customerTrn: prev.customerTrn || rec.trn || rec.customerTrn || '',
      customerAddress: prev.customerAddress || rec.customerAddress || '',
      lpo: prev.lpo || rec.lpoNumber || '',
      lpoDate: prev.lpoDate || rec.lpoDate || '',
      vatRate: prev.items.length > 0 ? prev.vatRate : vatOf(rec),
      items: prev.items.length > 0 ? prev.items : items
    };
  };

  const updateItem = (idx, patch) =>
    setAddNoteForm((prev) => ({ ...prev, items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)) }));
  const addItem = () =>
    setAddNoteForm((prev) => ({ ...prev, items: [...prev.items, { name: '', code: '', description: '', qty: 1, unit: 'Nos', rate: 0 }] }));
  const removeItem = (idx) =>
    setAddNoteForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));

  const invoiceOptions = useMemo(
    () => (invoices || []).map((i) => ({ no: invoiceNoOf(i), label: [invoiceNoOf(i), i.customer || i.customerName].filter(Boolean).join(' - '), rec: i })).filter((i) => i.no),
    [invoices]
  );

  // Empty form for a new delivery note.
  const makeEmptyForm = (notes) => ({
    owner: defaultOwner,
    type: 'Customer Delivery Note',
    deliveryNumber: nextDeliveryNumber(notes),
    date: todayDdMmYyyy(),
    order: '',
    orderName: '',
    orderNumber: '',
    store: 'Main Warehouse - Mussafah',
    invoice: '',
    lpo: '',
    lpoDate: '',
    approvedBy: defaultOwner,
    approvedContactNumber: defaultApproverPhone,
    receivedBy: '',
    location: '',
    stateRegion: 'Abu Dhabi',
    contactNumber: '',
    reference: '',
    remarks: '',
    updateMaterialCost: true,
    customer: '',
    customerTrn: '',
    customerAddress: '',
    vatRate: 5,
    items: []
  });
  const [addNoteForm, setAddNoteForm] = useState(() => makeEmptyForm(deliveryNotesProp));

  // Amounts: each line is qty x rate, then VAT on the sub total.
  const formSubTotal = addNoteForm.items.reduce((sum, it) => sum + (parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0), 0);
  const formVatRate = parseFloat(addNoteForm.vatRate) || 0;
  const formVat = Math.round(formSubTotal * formVatRate) / 100;
  const formTotal = Math.round((formSubTotal + formVat) * 100) / 100;
  const money = (n) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });


  // "Create Delivery Note" on a tax invoice opens the form filled from that invoice.
  useEffect(() => {
    if (!prefillInvoice) return;
    setEditingNoteId(null);
    setAddNoteForm(invoiceToForm(prefillInvoice, makeEmptyForm(deliveryNotes)));
    setIsAddModalOpen(true);
    if (onPrefillUsed) onPrefillUsed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillInvoice]);

  // Let the Sales page hide the mobile tab bar while the full-page form is open.
  useEffect(() => {
    if (!onViewModeChange) return;
    const mode = isAddModalOpen ? 'create' : 'list';
    Promise.resolve().then(() => onViewModeChange(mode));
  }, [isAddModalOpen, onViewModeChange]);

  const resetFilters = () => {
    setFilterOwner('All Owners');
    setFilterOrder('Select Order');
    setFilterInvoice('Select Invoice');
    setFilterType('All');
    setFilterCostUpdate('All');
    setSearchQuery('');
    setCurrentPage(1);
    toast.info('Delivery Note filters reset to default');
  };

  // Filter Logic
  const filteredNotes = useMemo(() => {
    return deliveryNotes.filter((note) => {
      if (filterOwner !== 'All Owners' && note.owner !== filterOwner) return false;
      if (filterOrder !== 'Select Order' && note.order !== filterOrder) return false;
      if (filterInvoice !== 'Select Invoice' && note.invoice !== filterInvoice) return false;
      if (filterType !== 'All' && note.type !== filterType) return false;
      if (filterCostUpdate !== 'All' && note.costUpdate !== filterCostUpdate) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = (note.number || '').toLowerCase().includes(q);
        const matchCust = (note.customer || '').toLowerCase().includes(q);
        const matchOwner = (note.owner || '').toLowerCase().includes(q);
        const matchOrder = (note.order || '').toLowerCase().includes(q);
        const matchLoc = (note.location || '').toLowerCase().includes(q);
        if (!matchNo && !matchCust && !matchOwner && !matchOrder && !matchLoc) return false;
      }
      return true;
    });
  }, [deliveryNotes, filterOwner, filterOrder, filterInvoice, filterType, filterCostUpdate, searchQuery]);

  // Pagination calculation
  const totalEntries = filteredNotes.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalEntries);
  const currentRows = filteredNotes.slice(startIndex, endIndex);

  // Submit Handler for Add Delivery Note (Image 1)
  const handleAddDeliveryNoteSubmit = (e) => {
    e.preventDefault();
    if (!addNoteForm.deliveryNumber.trim()) {
      toast.error('Please enter a Delivery Number');
      return;
    }

    const orderNo = addNoteForm.orderNumber || addNoteForm.order || '';
    const orderRec = orderOptions.find((o) => o.no === orderNo)?.rec;
    const invoiceRec = invoiceOptions.find((i) => i.no === addNoteForm.invoice)?.rec;
    const source = invoiceRec || orderRec || null;
    const formItems = addNoteForm.items.filter((it) => String(it.name || '').trim());
    const items = formItems.length > 0
      ? formItems.map((it) => ({ ...it, qty: parseFloat(it.qty) || 0, rate: parseFloat(it.rate) || 0 }))
      : toItems(source?.products);
    if (items.length === 0) {
      toast.error('Add at least one item to deliver');
      return;
    }

    const existing = editingNoteId ? deliveryNotes.find((n) => n.id === editingNoteId) : null;
    const newNote = {
      ...(existing || {}),
      id: existing ? existing.id : Date.now(),
      owner: addNoteForm.owner || defaultOwner,
      number: addNoteForm.deliveryNumber.trim() || nextDeliveryNumber(deliveryNotes),
      date: addNoteForm.date || todayDdMmYyyy(),
      customer: addNoteForm.customer || source?.customer || source?.customerName || '',
      customerTrn: addNoteForm.customerTrn || source?.trn || source?.customerTrn || '',
      customerAddress: addNoteForm.customerAddress || source?.customerAddress || '',
      order: orderNo,
      invoice: addNoteForm.invoice || '',
      type: addNoteForm.type,
      location: [addNoteForm.location, addNoteForm.stateRegion].filter(Boolean).join(', '),
      locationLine: addNoteForm.location,
      stateRegion: addNoteForm.stateRegion,
      orderName: addNoteForm.orderName,
      receivedBy: addNoteForm.receivedBy,
      contactNumber: addNoteForm.contactNumber,
      reference: addNoteForm.reference,
      remarks: addNoteForm.remarks,
      lpo: addNoteForm.lpo,
      lpoDate: addNoteForm.lpoDate,
      store: addNoteForm.store,
      approvedBy: addNoteForm.approvedBy,
      approvedContactNumber: addNoteForm.approvedContactNumber,
      vatRate: formVatRate,
      subTotal: Math.round(items.reduce((sum, it) => sum + (it.qty || 0) * (it.rate || 0), 0) * 100) / 100,
      ...(() => {
        const sub = items.reduce((sum, it) => sum + (it.qty || 0) * (it.rate || 0), 0);
        const total = Math.round((sub + Math.round(sub * formVatRate) / 100) * 100) / 100;
        return {
          totalAmount: total,
          cost: total > 0
            ? `AED ${money(total)}`
            : source ? String(source.amount ?? source.rawAmount ?? source.total ?? '') : existing?.cost || ''
        };
      })(),
      costUpdate: addNoteForm.updateMaterialCost ? 'Updated' : 'Pending',
      status: existing?.status || 'Delivered',
      items
    };

    const updatedList = existing
      ? deliveryNotes.map((n) => (n.id === existing.id ? newNote : n))
      : [newNote, ...deliveryNotes];
    setDeliveryNotes(updatedList);
    toast.success(existing ? `Delivery Note "${newNote.number}" updated` : `Delivery Note "${newNote.number}" created successfully!`);
    setIsAddModalOpen(false);
    setEditingNoteId(null);
    setAddNoteForm(makeEmptyForm(updatedList));
  };

  const closeForm = () => {
    setIsAddModalOpen(false);
    if (editingNoteId) {
      setEditingNoteId(null);
      setAddNoteForm(makeEmptyForm(deliveryNotes));
    }
  };

  const openNewForm = () => {
    setEditingNoteId(null);
    setAddNoteForm(makeEmptyForm(deliveryNotes));
    setIsAddModalOpen(true);
  };

  /** Opens the full-page form filled with a saved delivery note. */
  const openEditForm = (note) => {
    const base = makeEmptyForm(deliveryNotes);
    const region = note.stateRegion || EMIRATES.find((e) => String(note.location || '').endsWith(`, ${e}`)) || base.stateRegion;
    const locationLine = note.locationLine ?? (
      note.stateRegion || String(note.location || '').endsWith(`, ${region}`)
        ? String(note.location || '').replace(new RegExp(`,\\s*${region}$`), '')
        : note.location || ''
    );
    setAddNoteForm({
      ...base,
      owner: note.owner || base.owner,
      type: note.type || base.type,
      deliveryNumber: note.number || '',
      date: note.date || base.date,
      order: orderOptions.some((o) => o.no === note.order) ? note.order : '',
      orderNumber: note.order || '',
      orderName: note.orderName || '',
      store: note.store || base.store,
      invoice: note.invoice || '',
      lpo: note.lpo || '',
      lpoDate: note.lpoDate || '',
      approvedBy: note.approvedBy || base.approvedBy,
      approvedContactNumber: note.approvedContactNumber || base.approvedContactNumber,
      receivedBy: note.receivedBy || '',
      location: locationLine,
      stateRegion: region,
      contactNumber: note.contactNumber || '',
      reference: note.reference || '',
      remarks: note.remarks || '',
      updateMaterialCost: note.costUpdate ? note.costUpdate === 'Updated' : base.updateMaterialCost,
      customer: note.customer || '',
      customerTrn: note.customerTrn || '',
      customerAddress: note.customerAddress || '',
      vatRate: note.vatRate ?? base.vatRate,
      items: (note.items || []).map((it) => ({
        name: it.name || '',
        code: it.code || '',
        description: it.description || '',
        qty: it.qty ?? 1,
        unit: it.unit || 'Nos',
        rate: it.rate ?? 0
      }))
    });
    setEditingNoteId(note.id);
    setIsAddModalOpen(true);
  };

  const confirmDeleteNote = () => {
    if (!noteToDelete) return;
    setDeliveryNotes(deliveryNotes.filter((n) => n.id !== noteToDelete.id));
    toast.success(`Delivery Note ${noteToDelete.number || ''} deleted`);
    setNoteToDelete(null);
  };

  return (
    <div className="space-y-4">
      {!isAddModalOpen && (
      <>
      {/* ============================================================== */}
      {/* 1. FILTER CARD (Matching Reference Image Layout)               */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        {/* Row 1: Select Owner | Order | Invoice | Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Owner */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">Select Owner</label>
            <div className="relative">
              <select
                value={filterOwner}
                onChange={(e) => {
                  setFilterOwner(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
              >
                <option value="All Owners">All Owners</option>
                {ownerOptions.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Order */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">Order</label>
            <div className="relative">
              <select
                value={filterOrder}
                onChange={(e) => {
                  setFilterOrder(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
              >
                <option value="Select Order">Select Order</option>
                {[...new Set([...orderOptions.map((o) => o.no), ...deliveryNotes.map((n) => n.order).filter(Boolean)])].map((no) => (
                  <option key={no} value={no}>{no}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Invoice */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">Invoice</label>
            <div className="relative">
              <select
                value={filterInvoice}
                onChange={(e) => {
                  setFilterInvoice(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
              >
                <option value="Select Invoice">Select Invoice</option>
                {[...new Set([...invoiceOptions.map((i) => i.no), ...deliveryNotes.map((n) => n.invoice).filter(Boolean)])].map((no) => (
                  <option key={no} value={no}>{no}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* Cost Update */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">Cost Update</label>
            <div className="relative">
              <select
                value={filterCostUpdate}
                onChange={(e) => {
                  setFilterCostUpdate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
              >
                <option value="All">All</option>
                <option value="Updated">Updated</option>
                <option value="Pending">Pending</option>
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: Reset Action */}
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium underline flex items-center gap-1 cursor-pointer transition-colors"
          >
            <RotateCw className="w-3 h-3" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. TABLE CONTAINER (Header + Shows + Rows + Columns)           */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {/* Top Header: Title & + DELIVERY NOTE Button */}
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
              <FileText className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Delivery Note</h2>
          </div>

          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs hover:shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ DELIVERY NOTE</span>
          </button>
        </div>

        {/* Sub-bar: Shows [ 10 ▾ ] Rows & Search Delivery Note */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
            <span>Shows</span>
            <div className="relative inline-block">
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-8 pl-3 pr-7 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-700 focus:outline-hidden focus:border-blue-500 appearance-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
            <span>Rows</span>
          </div>

          <div className="relative w-full sm:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search Delivery Note"
              className="w-full h-9 pl-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Table View (Matching Image 1 Columns: SL.No, Owner, Number, Date, Customer, Order, Cost, Actions) */}
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <th className="py-3 px-4 text-center w-14">SL.No</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Number</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Store</th>
                <th className="py-3 px-4 text-right">Cost</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {currentRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-20 text-center text-slate-400 font-medium text-xs">
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <FileText className="w-9 h-9 text-slate-300 stroke-[1.5]" />
                      <span className="font-bold text-slate-600">No delivery notes found.</span>
                      <span className="text-[11px] text-slate-400">Click '+ DELIVERY NOTE' above to issue a dispatch slip.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                currentRows.map((note, index) => (
                  <tr key={note.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">
                      {String(startIndex + index + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800">{note.owner}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-blue-600 text-xs">{note.number}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                      {note.date}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800 max-w-[150px] truncate block" title={note.customer}>
                        {note.customer}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">{note.order}</td>
                    <td className="py-3.5 px-4 text-slate-600 text-[11px]">{note.store || '—'}</td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-mono font-bold text-slate-900 text-xs">{note.cost || '—'}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {note.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="relative inline-block text-left" data-dropdown-container>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveActionId(activeActionId === note.id ? null : note.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00607A] hover:bg-[#004d61] text-white text-xs font-semibold rounded-lg shadow-2xs transition cursor-pointer"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Action</span>
                          <ChevronDown className="w-3 h-3 ml-0.5" />
                        </button>
                        {activeActionId === note.id && (
                          <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-200/90 py-2 px-1 z-50 text-left">
                            <button type="button" onClick={() => { setActiveActionId(null); setSelectedNoteDetail(note); }} className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer">
                              <BookOpen className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                              <span>View</span>
                            </button>
                            <button type="button" onClick={() => { setActiveActionId(null); openEditForm(note); }} className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer">
                              <Edit3 className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                              <span>Edit</span>
                            </button>
                            <button type="button" onClick={() => { setActiveActionId(null); openNotePdf(note); }} className="w-full px-3 py-2 text-[13px] text-[#011635] hover:bg-slate-50 rounded-lg flex items-center gap-3 font-semibold transition cursor-pointer">
                              <Printer className="w-4 h-4 text-[#16477A] stroke-[1.8]" />
                              <span>Print / PDF</span>
                            </button>
                            <div className="my-1 border-t border-slate-100" />
                            <button type="button" onClick={() => { setActiveActionId(null); setNoteToDelete(note); }} className="w-full px-3 py-2 text-[13px] text-rose-600 hover:bg-rose-50/70 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer">
                              <Trash2 className="w-4 h-4 text-rose-600 stroke-[1.8]" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Showing {totalEntries === 0 ? 0 : startIndex + 1} to {endIndex} of {totalEntries} entries
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              &laquo;
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setCurrentPage(pageNum)}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  currentPage === pageNum
                    ? 'bg-[#00875A] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-medium text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              &raquo;
            </button>
          </div>
        </div>
      </div>

      </>
      )}

      {/* ============================================================== */}
      {/* 3. FULL PAGE: ADD DELIVERY NOTE                                */}
      {/* ============================================================== */}
      {isAddModalOpen && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 sm:p-6">
          <div>
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <div>
                  <h3 className="font-bold text-base text-slate-900">{editingNoteId ? `Edit Delivery Note ${addNoteForm.deliveryNumber}` : 'Add Delivery Note'}</h3>
                  {!editingNoteId && addNoteForm.invoice && (
                    <p className="text-[11px] text-slate-500">Filled from Tax Invoice {addNoteForm.invoice}. Check the details, then submit.</p>
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handleAddDeliveryNoteSubmit} className="space-y-5">
              {/* Tax Invoice No.: picking one fills the whole form from that invoice */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <label className="block text-xs font-bold text-[#011635] mb-1">Tax Invoice No.</label>
                <div className="relative max-w-xl">
                  <select
                    value={addNoteForm.invoice}
                    onChange={(e) => {
                      const val = e.target.value;
                      const rec = invoiceOptions.find((i) => i.no === val)?.rec;
                      setAddNoteForm(rec ? invoiceToForm(rec, { ...addNoteForm, items: [] }) : { ...addNoteForm, invoice: val });
                    }}
                    className="w-full px-3 pr-8 h-[38px] bg-white border border-slate-300 rounded-lg text-sm font-semibold text-slate-800 outline-none focus:border-[#011635] cursor-pointer appearance-none"
                  >
                    <option value="">Select a tax invoice to fill this delivery note</option>
                    {invoiceOptions.map((i) => (
                      <option key={i.no} value={i.no}>{i.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  {invoiceOptions.length === 0
                    ? 'No tax invoices yet. Create one under Tax Invoice first, or fill the form by hand.'
                    : 'Fills the customer, TRN, address, contact, LPO, reference, region and items from the invoice. You can still edit anything before submitting.'}
                </p>
              </div>

              {/* 2-Column Responsive Layout (Matching Image 1 Exactly) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                {/* ============ LEFT COLUMN ============ */}
                <div className="space-y-2">
                  {/* 1. Owner */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Owner
                    </label>
                    <div className="relative">
                      <User className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={addNoteForm.owner}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, owner: e.target.value })}
                        className="w-full pl-7 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                      >
                        {ownerOptions.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 2. Type * */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={addNoteForm.type}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, type: e.target.value })}
                        className="w-full px-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                      >
                        <option value="Customer Delivery Note">Customer Delivery Note</option>
                        <option value="Internal Transfer">Internal Transfer</option>
                        <option value="Return to Vendor">Return to Vendor</option>
                        <option value="Sample Dispatch">Sample Dispatch</option>
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 3. Delivery# * */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Delivery# <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        required
                        value={addNoteForm.deliveryNumber}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, deliveryNumber: e.target.value })}
                        className="flex-1 px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono font-bold text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                      />
                      <button
                        type="button"
                        onClick={() => toast.info('Delivery Note sequence CTDN# active')}
                        className="px-2 h-[30px] flex items-center justify-center bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 text-[#0284C7] cursor-pointer"
                        title="Sequence Settings"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 4. Date */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Date
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={addNoteForm.date}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, date: e.target.value })}
                        placeholder="16-11-2026"
                        className="w-full pl-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                      />
                      <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 5. Order * */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Order <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <div className="relative">
                      <select
                        value={addNoteForm.order}
                        onChange={(e) => {
                          const val = e.target.value;
                          const rec = orderOptions.find((o) => o.no === val)?.rec;
                          const base = { ...addNoteForm, order: val, orderNumber: val };
                          setAddNoteForm(rec ? orderToForm(rec, base) : base);
                        }}
                        className="w-full px-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                      >
                        <option value="">Select Order</option>
                        {orderOptions.map((o) => (
                          <option key={o.no} value={o.no}>{o.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 6. Order Name & No. (Two inputs side-by-side) */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Order Name & No.
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="Order Name"
                        value={addNoteForm.orderName}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, orderName: e.target.value })}
                        className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                      />
                      <input
                        type="text"
                        placeholder="Order Number"
                        value={addNoteForm.orderNumber}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, orderNumber: e.target.value })}
                        className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                      />
                    </div>
                  </div>

                  {/* 7. Store * */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Store <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={addNoteForm.store}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, store: e.target.value })}
                        className="w-full px-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                      >
                        <option value="Main Warehouse - Mussafah">Main Warehouse - Mussafah</option>
                        <option value="JAFZA Central Store">JAFZA Central Store</option>
                        <option value="Sharjah Industrial Store">Sharjah Industrial Store</option>
                        <option value="Al Quoz Depot">Al Quoz Depot</option>
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 9. LPO */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      LPO
                    </label>
                    <input
                      type="text"
                      placeholder="LPO"
                      value={addNoteForm.lpo}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, lpo: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 10. LPO Date */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      LPO Date
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="DD-MM-YYYY"
                        value={addNoteForm.lpoDate}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, lpoDate: e.target.value })}
                        className="w-full pl-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                      />
                      <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* ============ RIGHT COLUMN ============ */}
                <div className="space-y-2">
                  {/* 1. Approved By */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Approved By
                    </label>
                    <input
                      type="text"
                      value={addNoteForm.approvedBy}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, approvedBy: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 2. Approved Contact Number */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Approved Contact Number
                    </label>
                    <input
                      type="text"
                      value={addNoteForm.approvedContactNumber}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, approvedContactNumber: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 3. Received By */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Received By
                    </label>
                    <input
                      type="text"
                      placeholder="Received By"
                      value={addNoteForm.receivedBy}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, receivedBy: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 4. Location */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Location
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Location"
                      value={addNoteForm.location}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, location: e.target.value })}
                      className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 outline-none focus:bg-white focus:border-[#011635] resize-none h-[42px]"
                    />
                  </div>

                  {/* 5. State/Region */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      State/Region
                    </label>
                    <div className="relative">
                      <select
                        value={addNoteForm.stateRegion}
                        onChange={(e) => setAddNoteForm({ ...addNoteForm, stateRegion: e.target.value })}
                        className="w-full px-2.5 pr-7 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                      >
                        <option value="Abu Dhabi">Abu Dhabi</option>
                        <option value="Dubai">Dubai</option>
                        <option value="Sharjah">Sharjah</option>
                        <option value="Ajman">Ajman</option>
                        <option value="Umm Al-Quwain">Umm Al-Quwain</option>
                        <option value="Ras Al-Khaimah">Ras Al-Khaimah</option>
                        <option value="Fujairah">Fujairah</option>
                      </select>
                      <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* 6. Contact Number */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Contact Number
                    </label>
                    <input
                      type="text"
                      placeholder="Contact Number"
                      value={addNoteForm.contactNumber}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, contactNumber: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 7. Reference */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Reference
                    </label>
                    <input
                      type="text"
                      placeholder="Reference"
                      value={addNoteForm.reference}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, reference: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>

                  {/* 8. Remarks */}
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">
                      Remarks
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Remarks"
                      value={addNoteForm.remarks}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, remarks: e.target.value })}
                      className="w-full px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 outline-none focus:bg-white focus:border-[#011635] resize-none h-[50px]"
                    />
                  </div>
                </div>
              </div>

              {/* Customer (Bill To) */}
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-2">Customer (Bill To)</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Customer</label>
                    <input
                      type="text"
                      list="dn-customer-list"
                      placeholder="Customer name"
                      value={addNoteForm.customer}
                      onChange={(e) => {
                        const val = e.target.value;
                        const rec = (customers || []).find((c) => String(c.name || c.customerName || '').toLowerCase() === val.toLowerCase());
                        setAddNoteForm({
                          ...addNoteForm,
                          customer: val,
                          customerTrn: addNoteForm.customerTrn || rec?.trn || '',
                          customerAddress: addNoteForm.customerAddress || rec?.address || ''
                        });
                      }}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                    <datalist id="dn-customer-list">
                      {(customers || []).map((c, i) => (
                        <option key={c.id || i} value={c.name || c.customerName} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Customer TRN</label>
                    <input
                      type="text"
                      placeholder="TRN"
                      value={addNoteForm.customerTrn}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, customerTrn: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-0.5">Customer Address</label>
                    <input
                      type="text"
                      placeholder="Address"
                      value={addNoteForm.customerAddress}
                      onChange={(e) => setAddNoteForm({ ...addNoteForm, customerAddress: e.target.value })}
                      className="w-full px-2.5 h-[30px] bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                  </div>
                </div>
              </div>

              {/* Items to deliver */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">Items to Deliver</h4>
                  <button
                    type="button"
                    onClick={addItem}
                    className="px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Item
                  </button>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs min-w-[820px]">
                    <thead className="bg-[#011635] text-white">
                      <tr>
                        <th className="py-2 px-2 w-8 text-center font-semibold">#</th>
                        <th className="py-2 px-2 text-left font-semibold">Item</th>
                        <th className="py-2 px-2 text-left font-semibold w-32">Code</th>
                        <th className="py-2 px-2 text-left font-semibold">Description</th>
                        <th className="py-2 px-2 text-center font-semibold w-20">Unit</th>
                        <th className="py-2 px-2 text-right font-semibold w-20">Qty</th>
                        <th className="py-2 px-2 text-right font-semibold w-24">Rate</th>
                        <th className="py-2 px-2 text-right font-semibold w-28">Amount</th>
                        <th className="py-2 px-2 w-8" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {addNoteForm.items.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-5 text-center text-slate-400 text-[11px]">
                            Pick a Tax Invoice or Order above to fill the items, or click Add Item.
                          </td>
                        </tr>
                      ) : (
                        addNoteForm.items.map((it, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 px-2 text-center text-slate-500">{idx + 1}</td>
                            <td className="py-1.5 px-2">
                              <input value={it.name} onChange={(e) => updateItem(idx, { name: e.target.value })} placeholder="Item name" className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2">
                              <input value={it.code} onChange={(e) => updateItem(idx, { code: e.target.value })} className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs font-mono outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2">
                              <input value={it.description} onChange={(e) => updateItem(idx, { description: e.target.value })} className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2">
                              <input value={it.unit} onChange={(e) => updateItem(idx, { unit: e.target.value })} className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs text-center outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2">
                              <input type="number" min="0" step="any" value={it.qty} onChange={(e) => updateItem(idx, { qty: e.target.value })} className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs text-right font-mono outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2">
                              <input type="number" min="0" step="any" value={it.rate ?? ''} onChange={(e) => updateItem(idx, { rate: e.target.value })} placeholder="0.00" className="w-full px-2 h-[28px] bg-slate-50 border border-slate-200 rounded text-xs text-right font-mono outline-none focus:bg-white focus:border-[#011635]" />
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono font-semibold text-slate-800">
                              {money((parseFloat(it.qty) || 0) * (parseFloat(it.rate) || 0))}
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <button type="button" onClick={() => removeItem(idx)} className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer" title="Remove item">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="flex justify-end mt-3">
                  <div className="w-full sm:w-[320px] text-xs space-y-1.5">
                    <div className="flex justify-between px-2">
                      <span className="text-slate-600">Sub Total</span>
                      <span className="font-mono text-slate-800">AED {money(formSubTotal)}</span>
                    </div>
                    <div className="flex justify-between items-center px-2">
                      <span className="text-slate-600 flex items-center gap-1.5">
                        VAT
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={addNoteForm.vatRate}
                          onChange={(e) => setAddNoteForm({ ...addNoteForm, vatRate: e.target.value })}
                          className="w-14 px-1.5 h-[24px] bg-slate-50 border border-slate-200 rounded text-xs text-right font-mono outline-none focus:bg-white focus:border-[#011635]"
                        />
                        %
                      </span>
                      <span className="font-mono text-slate-800">AED {money(formVat)}</span>
                    </div>
                    <div className="flex justify-between px-3 py-2 rounded-lg bg-slate-100 font-bold text-slate-900">
                      <span>Total Amount</span>
                      <span className="font-mono">AED {money(formTotal)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions Row: Checkbox on Left | [Close] [Submit] on Right */}
              <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addNoteForm.updateMaterialCost}
                    onChange={(e) => setAddNoteForm({ ...addNoteForm, updateMaterialCost: e.target.checked })}
                    className="w-3.5 h-3.5 rounded text-rose-600 accent-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-bold text-rose-600">
                    Update material cost to order
                  </span>
                </label>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-3.5 py-1 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold transition text-xs cursor-pointer shadow-2xs"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1 rounded-md bg-[#139a9c] hover:bg-[#0e7490] text-white font-semibold transition text-xs cursor-pointer shadow-xs"
                  >
                    {editingNoteId ? 'Update' : 'Submit'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: VIEW DELIVERY NOTE DETAIL ================= */}
      {selectedNoteDetail && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900">
                    {selectedNoteDetail.number}
                  </h3>
                  <p className="text-[11px] text-slate-500">Official Dispatch Acknowledgement</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNoteDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Client / Consignee:</span>
                  <span className="font-bold text-slate-800">{selectedNoteDetail.customer}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Associated Order:</span>
                  <span className="font-mono text-slate-700">{selectedNoteDetail.order}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Reference:</span>
                  <span className="font-mono text-blue-600">{selectedNoteDetail.invoice}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery Site:</span>
                  <span className="text-slate-700 max-w-[220px] text-right">{selectedNoteDetail.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Received By:</span>
                  <span className="font-semibold text-slate-800">{selectedNoteDetail.receivedBy}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dispatch Date:</span>
                  <span className="font-mono text-slate-700">{selectedNoteDetail.date}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl space-y-2">
                <span className="font-bold text-slate-700 block">Dispatched Line Items:</span>
                <div className="space-y-1">
                  {selectedNoteDetail.items?.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                      <span>{it.name}</span>
                      <span className="font-mono font-bold text-slate-800">{it.qty} {it.unit}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 mt-5">
              <button
                type="button"
                onClick={() => setSelectedNoteDetail(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition cursor-pointer text-xs"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const n = selectedNoteDetail;
                  setSelectedNoteDetail(null);
                  openEditForm(n);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold transition cursor-pointer text-xs flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => openNotePdf(selectedNoteDetail)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold transition cursor-pointer text-xs flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                View PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  toast.success(`Delivery Note ${selectedNoteDetail.number} confirmed`);
                  setSelectedNoteDetail(null);
                }}
                className="px-5 py-2 rounded-xl bg-[#011635] hover:bg-[#07244a] text-white font-bold transition shadow-xs cursor-pointer text-xs"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CONFIRM DELETE ================= */}
      {noteToDelete && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">Delete delivery note?</h3>
                <p className="text-[12px] text-slate-500">{noteToDelete.number} for {noteToDelete.customer || 'this customer'} will be removed. This can't be undone.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setNoteToDelete(null)}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteNote}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition cursor-pointer text-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <CommercialDocumentPdfModal
        isOpen={Boolean(pdfNote)}
        onClose={() => setPdfNote(null)}
        docType="DELIVERY NOTE"
        data={pdfNote}
      />
    </div>
  );
}
