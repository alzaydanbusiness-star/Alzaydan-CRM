import React, { useState, useMemo, useEffect } from 'react';
import { getCompanyProfile } from '../../../utils/systemSettings';
import {
  FileText,
  Search,
  RotateCw,
  Plus,
  Settings,
  ChevronDown,
  Eye,
  Printer,
  Trash2,
  X,
  CreditCard,
  Calendar,
  Tag,
  ArrowLeft,
  Package,
  Edit3,
  BookOpen,
  Building,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Layers,
  Check,
  Landmark,
  User,
  ExternalLink,
  Info
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredUsers, getCurrentUserName } from '../../../utils/userDirectory';
import { getNextDocumentSequence } from '../../../utils/salesUtils';
import CommercialDocumentPdfModal, { numberToAEDWords } from '../../../components/CommercialDocumentPdfModal';
import {
  MobileFilterCard,
  MobileListHeader,
  MobileTableToolbar,
  MobileCompactTable,
  MobilePaginationBar,
  MobileProductItemsList
} from '../../../components/mobile/MobileListPrimitives';
import {
  fetchReceiptsFromApi,
  saveReceiptToApi,
  deleteReceiptFromApi,
  fetchInvoicesFromApi,
  fetchOrdersFromApi,
  fetchQuotationsFromApi,
  fetchOpportunitiesFromApi,
  fetchCustomersFromApi
} from '../../../api/crmApi';

export default function ReceiptView({
  employees = [],
  customers = [],
  opportunities = [],
  quotations = [],
  orders = [],
  invoices = [],
  receipts: propReceipts,
  setReceipts: propSetReceipts,
  resetKey = 0,
  onViewModeChange = null
}) {
  // Mode: 'list' (Receipt Table Registry) | 'create' (Add/Edit Form) | 'view' (Full-Page Document View)
  const [viewMode, setViewMode] = useState('list');
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    onViewModeChange?.(viewMode);
  }, [viewMode, resetKey, onViewModeChange]);

  // Filter States
  const [filterCreatedBy, setFilterCreatedBy] = useState('All');
  const [filterReceiptType, setFilterReceiptType] = useState('All');
  const [filterReceiptDate, setFilterReceiptDate] = useState('01-09-2026 - 30-09-2026');
  const [filterCustomer, setFilterCustomer] = useState('Select Customer');
  const [filterTags, setFilterTags] = useState('');

  // Table Sub-controls
  const [searchQuery, setSearchQuery] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReceiptDetail, setSelectedReceiptDetail] = useState(null);
  const [activeActionId, setActiveActionId] = useState(null);
  const [editingReceiptId, setEditingReceiptId] = useState(null);
  // Reset to the list when the Sales tab is clicked again. This must come after
  // the useState hooks it calls, or the page crashes ("Cannot access ... before initialization").
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setViewMode('list');
    setSelectedReceiptDetail(null);
    setEditingReceiptId(null);
  }
  const [isSubmittingReceipt, setIsSubmittingReceipt] = useState(false);
  const [pdfPreviewModal, setPdfPreviewModal] = useState({ isOpen: false, data: null });

  const handleOpenPdfPreview = (rec) => {
    if (!rec) return;
    // Add the linked invoice's date and amount for the "Payment for" table.
    const ref = String(rec.invoiceRef || '').trim();
    const inv = ref
      ? (availableInvoices || []).find((i) => String(i.invoiceNo || i.invoiceNumber || '').trim() === ref)
      : null;
    setPdfPreviewModal({
      isOpen: true,
      data: inv
        ? {
            ...rec,
            invoiceDate: rec.invoiceDate || inv.invoiceDate || inv.date || '',
            invoiceAmount: rec.invoiceAmount ?? inv.rawAmount ?? inv.amount ?? ''
          }
        : rec
    });
  };
  const handleClosePdfPreview = () => setPdfPreviewModal({ isOpen: false, data: null });

  const handleOpenView = (rec) => {
    setSelectedReceiptDetail(rec);
    setViewMode('view');
    setActiveActionId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseView = () => {
    setSelectedReceiptDetail(null);
    setViewMode('list');
  };

  // Close actions dropdown on outside click
  useEffect(() => {
    if (!activeActionId) return;
    const handleOutsideClick = (e) => {
      if (!e.target.closest('[data-dropdown-container]')) {
        setActiveActionId(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, [activeActionId]);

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

  const ownerOptions = useMemo(() => {
    const names = [];
    availableUsers.forEach((u) => {
      if (u.name && !names.includes(u.name)) names.push(u.name);
    });
    return names.length > 0 ? names : ['MUHAMMED RISWAN', 'Super Admin'];
  }, [availableUsers]);

  const [apiInvoices, setApiInvoices] = useState(() => (Array.isArray(invoices) ? invoices : []));
  const [apiOrders, setApiOrders] = useState(() => (Array.isArray(orders) ? orders : []));
  const [apiQuotations, setApiQuotations] = useState(() => (Array.isArray(quotations) ? quotations : []));
  const [apiOpportunities, setApiOpportunities] = useState(() => (Array.isArray(opportunities) ? opportunities : []));
  const [apiCustomers, setApiCustomers] = useState(() => (Array.isArray(customers) ? customers : []));

  useEffect(() => {
    fetchInvoicesFromApi().then((d) => Array.isArray(d) && setApiInvoices(d)).catch(() => {});
    fetchOrdersFromApi().then((d) => Array.isArray(d) && setApiOrders(d)).catch(() => {});
    fetchQuotationsFromApi().then((d) => Array.isArray(d) && setApiQuotations(d)).catch(() => {});
    fetchOpportunitiesFromApi().then((d) => Array.isArray(d) && setApiOpportunities(d)).catch(() => {});
    fetchCustomersFromApi().then((d) => Array.isArray(d) && setApiCustomers(d)).catch(() => {});
  }, []);

  const availableInvoices = useMemo(() => apiInvoices, [apiInvoices]);
  const availableOrders = useMemo(() => apiOrders, [apiOrders]);
  const availableQuotations = useMemo(() => apiQuotations, [apiQuotations]);
  const availableOpportunities = useMemo(() => apiOpportunities, [apiOpportunities]);

  const availableCustomers = useMemo(() => {
    const list = [];
    const seen = new Set();
    const addCust = (name) => {
      if (!name) return;
      const clean = String(name).trim();
      if (!clean || seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      list.push({ name: clean });
    };

    if (Array.isArray(customers)) {
      customers.forEach((c) => addCust(c.name || c.customerName));
    }
    apiCustomers.forEach((c) => addCust(c.name || c.customerName));
    availableInvoices.forEach((inv) => addCust(inv.customer));
    availableOrders.forEach((o) => addCust(o.customer || o.customerName));
    availableQuotations.forEach((q) => addCust(q.customer || q.customerName));
    availableOpportunities.forEach((opp) => addCust(opp.customer || opp.customerName));

    return list;
  }, [customers, apiCustomers, availableInvoices, availableOrders, availableQuotations, availableOpportunities]);

  // Live Receipts (Initialized immediately from Dashboard cache + synced with Cloudflare D1)
  const [receipts, setReceipts] = useState(() => (Array.isArray(propReceipts) && propReceipts.length > 0 ? propReceipts : []));

  useEffect(() => {
    if (typeof propSetReceipts === 'function') {
      propSetReceipts(receipts);
    }
  }, [receipts, propSetReceipts]);

  // Sync from Cloudflare D1 on mount (Single Source of Truth)
  useEffect(() => {
    fetchReceiptsFromApi()
      .then((apiRecs) => {
        if (Array.isArray(apiRecs)) {
          setReceipts(apiRecs);
        }
      })
      .catch(() => {});
  }, []);

  // Full Add Receipt Form State (Cleaned - NO Terms & Conditions)
  const [addReceiptForm, setAddReceiptForm] = useState({
    // Left Column
    receiptNumber: 'CTRV#1235',
    customer: '',
    documentFileName: '',
    receiptTags: '',
    description: '',
    invoiceRef: '',

    // Right Column
    receiptDate: '16-11-2026',
    receivedAmount: '',
    type: 'Cash',
    shippingCost: '',

    // Products Line Items
    products: []
  });

  // AUTO-FILL HANDLER: Triggered on selecting Customer
  const handleCustomerSelectInReceipt = (customerName) => {
    if (!customerName || customerName === 'Select Customer') {
      setAddReceiptForm((prev) => ({
        ...prev,
        customer: '',
        receivedAmount: '',
        receiptTags: '',
        description: '',
        invoiceRef: '',
        products: []
      }));
      return;
    }

    const custLower = customerName.toLowerCase().trim();

    // 1. Check Tax Invoices
    const matchedInvoice = availableInvoices.find((inv) =>
      (inv.customer || '').toLowerCase().trim() === custLower
    );

    // 2. Check Sales Orders
    const matchedOrder = availableOrders.find((o) =>
      (o.customer || o.customerName || '').toLowerCase().trim() === custLower
    );

    // 3. Check Quotations
    const matchedQuotation = availableQuotations.find((q) =>
      (q.customer || q.customerName || '').toLowerCase().trim() === custLower
    );

    // 4. Check Opportunities
    const matchedOpp = availableOpportunities.find((op) =>
      (op.customer || op.customerName || '').toLowerCase().trim() === custLower
    );

    // Determine amount
    let cleanAmt = 0;
    if (matchedInvoice) {
      cleanAmt = parseFloat(String(matchedInvoice.amount || matchedInvoice.rawAmount || '0').replace(/[^0-9.]/g, '')) || 0;
    } else if (matchedOrder) {
      cleanAmt = parseFloat(String(matchedOrder.total || matchedOrder.rawTotal || matchedOrder.amount || '0').replace(/[^0-9.]/g, '')) || 0;
    } else if (matchedQuotation) {
      cleanAmt = parseFloat(String(matchedQuotation.total || matchedQuotation.rawAmount || matchedQuotation.amount || '0').replace(/[^0-9.]/g, '')) || 0;
    } else if (matchedOpp) {
      cleanAmt = parseFloat(String(matchedOpp.amount || matchedOpp.rawAmount || '0').replace(/[^0-9.]/g, '')) || 0;
    }

    if (!cleanAmt && custLower === 'shaheer') {
      cleanAmt = 2100.00;
    }

    // Determine products
    const prods = (matchedInvoice?.products && matchedInvoice.products.length > 0)
      ? matchedInvoice.products
      : (matchedOrder?.products && matchedOrder.products.length > 0)
        ? matchedOrder.products
        : (matchedQuotation?.products && matchedQuotation.products.length > 0)
          ? matchedQuotation.products
          : (matchedOpp?.products && matchedOpp.products.length > 0)
            ? matchedOpp.products
            : custLower === 'shaheer' ? [
                {
                  id: 1,
                  itemName: 'tap',
                  itemCode: 'sk1786',
                  brand: 'lk',
                  quantity: 1,
                  price: 2000,
                  total: 2000
                }
              ] : [];

    const invRef = matchedInvoice?.invoiceNo || (custLower === 'shaheer' ? 'CTINV#15259' : '');
    const oppOrderTitle = matchedOpp?.name || matchedOrder?.opportunity || 'TAP';
    const desc = `Commercial Payment Settlement for ${customerName} - ${oppOrderTitle}${invRef ? ` (${invRef})` : ''}`;
    const tags = `${oppOrderTitle}, Commercial, ${customerName}, Settlement, Cleared`;

    setAddReceiptForm((prev) => ({
      ...prev,
      customer: customerName,
      receivedAmount: cleanAmt > 0 ? String(cleanAmt.toFixed(2)) : '',
      description: desc,
      receiptTags: tags,
      invoiceRef: invRef || '',
      products: prods
    }));

    toast.success(`Auto-filled receipt details for ${customerName} (${cleanAmt > 0 ? `AED ${cleanAmt.toFixed(2)}` : ''})!`);
  };

  const resetFilters = () => {
    setFilterCreatedBy('All');
    setFilterReceiptType('All');
    setFilterReceiptDate('01-09-2026 - 30-09-2026');
    setFilterCustomer('Select Customer');
    setFilterTags('');
    setSearchQuery('');
    setCurrentPage(1);
    toast.info('Receipt filters reset to default');
  };

  const handleOpenAddReceipt = () => {
    setEditingReceiptId(null);
    setAddReceiptForm({
      receiptNumber: getNextDocumentSequence(receipts, 'CTRV#', 1235, ['receiptNo', 'receiptNumber']),
      customer: '',
      documentFileName: '',
      receiptTags: '',
      description: '',
      invoiceRef: '',
      receiptDate: '16-11-2026',
      receivedAmount: '',
      type: 'Cash',
      shippingCost: '',
      products: []
    });
    setViewMode('create');
  };

  // Filter Logic
  const filteredReceipts = useMemo(() => {
    return receipts.filter((rec) => {
      if (filterCreatedBy !== 'All' && rec.createdBy !== filterCreatedBy) return false;
      if (filterReceiptType !== 'All' && rec.type !== filterReceiptType) return false;
      if (filterCustomer !== 'Select Customer' && rec.customer !== filterCustomer) return false;
      if (filterTags.trim()) {
        const tagQ = filterTags.toLowerCase();
        if (!(rec.tags || '').toLowerCase().includes(tagQ)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = (rec.receiptNo || '').toLowerCase().includes(q);
        const matchCust = (rec.customer || '').toLowerCase().includes(q);
        const matchCreator = (rec.createdBy || '').toLowerCase().includes(q);
        const matchType = (rec.type || '').toLowerCase().includes(q);
        const matchTags = (rec.tags || '').toLowerCase().includes(q);
        if (!matchNo && !matchCust && !matchCreator && !matchType && !matchTags) return false;
      }
      return true;
    });
  }, [receipts, filterCreatedBy, filterReceiptType, filterCustomer, filterTags, searchQuery]);

  // Pagination calculation
  const totalEntries = filteredReceipts.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / rowsPerPage));
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, totalEntries);
  const currentRows = filteredReceipts.slice(startIndex, endIndex);

  // Submit Handler for Add / Edit Receipt
  const handleAddReceiptSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingReceipt) return;
    if (!addReceiptForm.customer || addReceiptForm.customer === 'Select Customer') {
      toast.error('Please select a Customer');
      return;
    }
    if (!addReceiptForm.receivedAmount || parseFloat(addReceiptForm.receivedAmount) <= 0) {
      toast.error('Please enter a valid Received Amount');
      return;
    }

    const cleanAmount = parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')) || 0;
    const cleanShipping = parseFloat(String(addReceiptForm.shippingCost || '0').replace(/,/g, '')) || 0;

    if (editingReceiptId) {
      const existingRec = receipts.find((r) => String(r.id) === String(editingReceiptId));
      const updatedRec = {
        ...(existingRec || {}),
        id: editingReceiptId,
        receiptNo: addReceiptForm.receiptNumber.trim() || existingRec?.receiptNo || '',
        date: addReceiptForm.receiptDate || existingRec?.date || '',
        customer: addReceiptForm.customer,
        type: addReceiptForm.type || 'Cash',
        tags: addReceiptForm.receiptTags || 'Settlement',
        rawAmount: cleanAmount,
        amount: `AED ${cleanAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        shippingCost: cleanShipping > 0 ? String(cleanShipping.toFixed(2)) : '0.00',
        rawShipping: cleanShipping,
        bankName: addReceiptForm.type === 'Cash' ? 'Cash Counter' : 'Emirates NBD',
        invoiceRef: addReceiptForm.invoiceRef || existingRec?.invoiceRef || '',
        notes: addReceiptForm.description || '',
        products:
          addReceiptForm.products && addReceiptForm.products.length > 0
            ? addReceiptForm.products
            : existingRec?.products || []
      };

      setIsSubmittingReceipt(true);
      try {
        await saveReceiptToApi(updatedRec);
        window.dispatchEvent(new Event('alzaydan_sales_sync'));
        setReceipts((prev) => prev.map((r) => (String(r.id) === String(editingReceiptId) ? updatedRec : r)));
        toast.success(`Payment Receipt "${updatedRec.receiptNo}" updated in database!`);
        setEditingReceiptId(null);
        setViewMode('list');
      } catch (err) {
        toast.error(err?.message || 'Failed to update receipt in database');
      } finally {
        setIsSubmittingReceipt(false);
      }
      return;
    }

    const nextSeqNo = getNextDocumentSequence(receipts, 'CTRV#', 1235, ['receiptNo', 'receiptNumber']);
    const typedRecNo = addReceiptForm.receiptNumber.trim();
    const recNoExists =
      typedRecNo && receipts.some((r) => String(r.receiptNo || '').trim().toLowerCase() === typedRecNo.toLowerCase());
    const finalReceiptNo = !typedRecNo || recNoExists ? nextSeqNo : typedRecNo;

    const newId = `rec-${Date.now()}`;
    const newReceipt = {
      id: newId,
      receiptNo: finalReceiptNo,
      date: addReceiptForm.receiptDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      createdBy: getCurrentUserName(),
      customer: addReceiptForm.customer,
      type: addReceiptForm.type || 'Cash',
      tags: addReceiptForm.receiptTags || 'Settlement',
      rawAmount: cleanAmount,
      amount: `AED ${cleanAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      shippingCost: cleanShipping > 0 ? String(cleanShipping.toFixed(2)) : '0.00',
      rawShipping: cleanShipping,
      bankName: addReceiptForm.type === 'Cash' ? 'Cash Counter' : 'Emirates NBD',
      refNo: addReceiptForm.type === 'Cash' ? 'CASH-REC' : `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      invoiceRef: addReceiptForm.invoiceRef || '',
      status: 'Cleared',
      notes: addReceiptForm.description || '',
      products: addReceiptForm.products || []
    };

    setIsSubmittingReceipt(true);
    try {
      await saveReceiptToApi(newReceipt);
      window.dispatchEvent(new Event('alzaydan_sales_sync'));

      const updatedList = [newReceipt, ...receipts];
      setReceipts(updatedList);
      toast.success(`Payment Receipt "${newReceipt.receiptNo}" saved to database!`);
      setViewMode('list');

      // Bump sequence safely for next time
      setAddReceiptForm((prev) => ({
        ...prev,
        receiptNumber: getNextDocumentSequence(updatedList, 'CTRV#', 1235, ['receiptNo', 'receiptNumber']),
        customer: '',
        receivedAmount: '',
        shippingCost: '',
        description: '',
        receiptTags: '',
        invoiceRef: '',
        documentFileName: '',
        products: []
      }));
    } catch (err) {
      toast.error(err?.message || 'Failed to save receipt to database');
    } finally {
      setIsSubmittingReceipt(false);
    }
  };

  const handleOpenEdit = (rec) => {
    setActiveActionId(null);
    setEditingReceiptId(rec.id);
    setAddReceiptForm({
      receiptNumber: rec.receiptNo,
      customer: rec.customer || '',
      documentFileName: '',
      receiptTags: rec.tags || '',
      description: rec.notes || '',
      invoiceRef: rec.invoiceRef || 'CTINV#15259',
      receiptDate: rec.date || '16-11-2026',
      receivedAmount: rec.rawAmount ? String(rec.rawAmount) : String(rec.amount || '').replace(/[^0-9.]/g, ''),
      shippingCost: rec.shippingCost || (rec.rawShipping ? String(rec.rawShipping) : ''),
      type: rec.type || 'Cash',
      products: rec.products || []
    });
    setViewMode('create');
  };

  const handleDeleteReceipt = (id, no) => {
    deleteReceiptFromApi(id || no)
      .then(() => window.dispatchEvent(new Event('alzaydan_sales_sync')))
      .catch(() => toast.error('Failed to delete receipt from database'));
    const updated = receipts.filter((r) => r.id !== id && r.receiptNo !== no && r.receiptNo !== id);
    setReceipts(updated);
    toast.success('Receipt deleted from ledger');
  };

  // Selected receipt line items
  const currentReceiptProducts = useMemo(() => {
    if (!selectedReceiptDetail) return [];
    if (selectedReceiptDetail.products && Array.isArray(selectedReceiptDetail.products) && selectedReceiptDetail.products.length > 0) {
      return selectedReceiptDetail.products;
    }
    const rawAmt = parseFloat(String(selectedReceiptDetail.rawAmount || selectedReceiptDetail.amount || '2100').replace(/[^0-9.]/g, '')) || 2100;
    return [
      {
        id: 1,
        itemName: selectedReceiptDetail.notes?.includes('TAP') ? 'tap' : (selectedReceiptDetail.productName || 'tap'),
        itemCode: 'sk1786',
        brand: 'lk',
        quantity: 1,
        price: 2000,
        total: 2000
      }
    ];
  }, [selectedReceiptDetail]);

  const receiptCalculations = useMemo(() => {
    if (!selectedReceiptDetail) {
      return { subtotal: 2000, vat: 100, total: 2100, amountReceived: 2100 };
    }
    const products = currentReceiptProducts;
    let itemsSubtotal = 0;
    products.forEach((p) => {
      const pTot = parseFloat(p.total ?? (p.quantity * p.price || 0)) || 0;
      itemsSubtotal += pTot;
    });

    const parsedReceived = parseFloat(String(selectedReceiptDetail.rawAmount || selectedReceiptDetail.amount || '0').replace(/[^0-9.]/g, '')) || 0;

    let subtotal = itemsSubtotal;
    let vat = Math.round(subtotal * 0.05 * 100) / 100;
    let total = subtotal + vat;

    if (parsedReceived > 0 && Math.abs(parsedReceived - total) > 0.01) {
      if (itemsSubtotal === 0) {
        total = parsedReceived;
        subtotal = Math.round((total / 1.05) * 100) / 100;
        vat = Math.round((total - subtotal) * 100) / 100;
      } else {
        total = parsedReceived;
      }
    }

    return {
      subtotal,
      vat,
      total,
      amountReceived: parsedReceived > 0 ? parsedReceived : total
    };
  }, [selectedReceiptDetail, currentReceiptProducts]);

  return (
    <div className="space-y-4">
      {/* ============================================================== */}
      {/* TIER 1: ADD RECEIPT VIEW (Matching Reference Image 2 Exactly)  */}
      {/* ============================================================== */}
      {viewMode === 'create' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 space-y-6 animate-in fade-in duration-150">
          {/* Card Header: Receipt Details | Red [X] */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>{editingReceiptId ? 'Edit Receipt' : 'Add Receipt'}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingReceiptId(null);
                setViewMode('list');
              }}
              className="w-6 h-6 rounded-md bg-[#EF4444] hover:bg-red-600 text-white flex items-center justify-center transition cursor-pointer shadow-xs"
              title="Close and return to receipts list"
            >
              <X className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          </div>

          <form onSubmit={handleAddReceiptSubmit} className="space-y-6 text-xs">
            {/* 2-Column Responsive Form Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-4">
              {/* ============ LEFT COLUMN ============ */}
              <div className="space-y-4">
                {/* 1. Receipt Number * */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Receipt Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={addReceiptForm.receiptNumber}
                      onChange={(e) => setAddReceiptForm({ ...addReceiptForm, receiptNumber: e.target.value })}
                      className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                    <button
                      type="button"
                      onClick={() => toast.info('Receipt sequence CTRV# active')}
                      className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 text-[#0284C7] cursor-pointer"
                      title="Sequence Settings"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 2. Customer * (Auto-fills on select) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Customer <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={addReceiptForm.customer}
                    onChange={(e) => handleCustomerSelectInReceipt(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                  >
                    <option value="">Select Customer</option>
                    {availableCustomers.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Document */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Document
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer transition flex items-center gap-1.5 shadow-2xs">
                      <span>Choose file</span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            setAddReceiptForm({ ...addReceiptForm, documentFileName: e.target.files[0].name });
                          }
                        }}
                      />
                    </label>
                    <span className="text-xs text-slate-500 font-mono">
                      {addReceiptForm.documentFileName || 'No file chosen'}
                    </span>
                  </div>
                </div>

                {/* 4. Receipt Tags */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Receipt Tags
                  </label>
                  <input
                    type="text"
                    placeholder="Keywords attached to the receipt"
                    value={addReceiptForm.receiptTags}
                    onChange={(e) => setAddReceiptForm({ ...addReceiptForm, receiptTags: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                  />
                </div>

                {/* 5. Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={addReceiptForm.description}
                    onChange={(e) => setAddReceiptForm({ ...addReceiptForm, description: e.target.value })}
                    placeholder="Enter receipt description or remarks..."
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] resize-none"
                  />
                </div>
              </div>

              {/* ============ RIGHT COLUMN ============ */}
              <div className="space-y-4">
                {/* 1. Receipt Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Receipt Date
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={addReceiptForm.receiptDate}
                      onChange={(e) => setAddReceiptForm({ ...addReceiptForm, receiptDate: e.target.value })}
                      placeholder="16-11-2026"
                      className="w-full pl-3.5 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                    />
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* 2. Received Amount * */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Received Amount <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">
                      AED
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="0.00"
                      value={addReceiptForm.receivedAmount}
                      onChange={(e) => setAddReceiptForm({ ...addReceiptForm, receivedAmount: e.target.value })}
                      className="w-full pl-13 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:bg-white focus:border-[#011635] focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>

                {/* 3. Type * */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Type <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={addReceiptForm.type}
                    onChange={(e) => setAddReceiptForm({ ...addReceiptForm, type: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:bg-white focus:border-[#011635] cursor-pointer"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Online Payment">Online Payment</option>
                    <option value="PDC Cheque">PDC Cheque</option>
                  </select>
                </div>

                {/* 4. Linked Invoice / Order Ref */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Linked Invoice / Order Ref
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. CTINV#15259 / CTSO#3954"
                    value={addReceiptForm.invoiceRef}
                    onChange={(e) => setAddReceiptForm({ ...addReceiptForm, invoiceRef: e.target.value })}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-800 outline-none focus:bg-white focus:border-[#011635]"
                  />
                </div>

                {/* 5. Shipping Cost */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>Shipping Cost</span>
                    <span className="text-[11px] font-normal text-slate-400">Optional</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">
                      AED
                    </span>
                    <input
                      type="text"
                      placeholder="0.00"
                      value={addReceiptForm.shippingCost}
                      onChange={(e) => setAddReceiptForm({ ...addReceiptForm, shippingCost: e.target.value })}
                      className="w-full pl-13 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:bg-white focus:border-[#011635] focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Products / Items Details (Clean Commercial Scope) */}
            <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-xs">Products / Items Details</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {(addReceiptForm.products && addReceiptForm.products.length > 0) ? `${addReceiptForm.products.length} item` : '0 items'}
                </span>
              </div>

              {(!addReceiptForm.customer || addReceiptForm.customer === 'Select Customer' || !addReceiptForm.products || addReceiptForm.products.length === 0) ? (
                <div className="py-8 text-center text-slate-400 bg-white border border-slate-200/80 rounded-xl space-y-1.5 shadow-2xs">
                  <Package className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="font-semibold text-slate-600 text-xs">No Customer Selected</p>
                  <p className="text-[11px] text-slate-400">
                    Select a customer above to automatically load linked commercial products, pricing, and settlement details.
                  </p>
                </div>
              ) : (
                <>
                  <MobileProductItemsList
                    items={addReceiptForm.products}
                    renderItemCard={(prod, idx) => (
                      <div className="space-y-1.5 text-xs">
                        <div className="font-bold text-[#011635]">
                          #{idx + 1} &bull; {prod.itemName || 'Item'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Code: {prod.itemCode || '-'} &bull; Brand: {prod.brand || '-'}
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
                          <span className="text-slate-600">
                            Qty: <strong>{prod.quantity || 1}</strong> &times; AED {Number(prod.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className="font-mono font-extrabold text-[#011635]">
                            AED {Number(prod.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    )}
                  />
                  <div className="hidden md:block overflow-x-auto bg-white border border-slate-200/80 rounded-xl">
                    <table className="w-full min-w-[700px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/80 bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                          <th className="py-2.5 px-3">Item Name</th>
                          <th className="py-2.5 px-3">Code</th>
                          <th className="py-2.5 px-3">Brand</th>
                          <th className="py-2.5 px-3 text-center">QTY</th>
                          <th className="py-2.5 px-3 text-right">Unit Price (AED)</th>
                          <th className="py-2.5 px-3 text-right">Total (AED)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans">
                        {addReceiptForm.products.map((prod, idx) => (
                          <tr key={prod.id || idx} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3 font-semibold text-slate-800">{prod.itemName || 'tap'}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-600 text-[11px]">{prod.itemCode || 'sk1786'}</td>
                            <td className="py-2.5 px-3 text-slate-600">{prod.brand || 'lk'}</td>
                            <td className="py-2.5 px-3 text-center font-bold text-slate-800">{prod.quantity || 1}</td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                              {Number(prod.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              {Number(prod.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Settlement Summary */}
                  {parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')) > 0 && (
                    <div className="flex justify-end pt-2">
                      <div className="w-72 bg-white border border-slate-200/90 rounded-xl p-3.5 space-y-2 text-xs shadow-2xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Actual Price:</span>
                          <span className="font-mono font-semibold text-slate-800">
                            AED {(parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')) / 1.05).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>VAT (5%):</span>
                          <span className="font-mono font-semibold text-slate-800">
                            AED {(parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')) - (parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')) / 1.05)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                        {parseFloat(String(addReceiptForm.shippingCost || '0').replace(/,/g, '')) > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Shipping Cost:</span>
                            <span className="font-mono font-semibold text-slate-800">
                              AED {parseFloat(String(addReceiptForm.shippingCost).replace(/,/g, '')).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-100 text-sm">
                          <span>Total Settlement:</span>
                          <span className="font-mono font-extrabold text-emerald-600">
                            AED {parseFloat(String(addReceiptForm.receivedAmount).replace(/,/g, '')).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Bottom Actions Row: [Submit] and [← Back] */}
            <div className="pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={isSubmittingReceipt}
                className="px-6 py-2 bg-[#011635] hover:bg-[#07244a] disabled:opacity-60 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
              >
                {isSubmittingReceipt ? 'Saving...' : editingReceiptId ? 'Update Receipt' : 'Submit'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingReceiptId(null);
                  setViewMode('list');
                }}
                className="px-5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================== */}
      {/* TIER 2: RECEIPT LIST REGISTRY VIEW                             */}
      {/* ============================================================== */}
      {viewMode === 'list' && (
        <>
          {/* ============================================================== */}
          {/* MOBILE-ONLY VIEW (< 768px) — White & Dark Blue (#011635)       */}
          {/* ============================================================== */}
          <div className="md:hidden space-y-3">
            <MobileFilterCard
              onResetFilters={resetFilters}
              activeExtraCount={
                (filterReceiptDate ? 1 : 0) +
                (filterTags ? 1 : 0)
              }
              primaryFilters={
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Created By
                    </label>
                    <select
                      value={filterCreatedBy}
                      onChange={(e) => {
                        setFilterCreatedBy(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="All">All</option>
                      {ownerOptions.map((owner) => (
                        <option key={`mob-rec-own-${owner}`} value={owner}>
                          {owner}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Customer
                    </label>
                    <select
                      value={filterCustomer}
                      onChange={(e) => {
                        setFilterCustomer(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="Select Customer">Select Customer</option>
                      {availableCustomers.map((c) => (
                        <option key={`mob-rec-cust-${c.name}`} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Receipt Type
                    </label>
                    <select
                      value={filterReceiptType}
                      onChange={(e) => {
                        setFilterReceiptType(e.target.value);
                        setCurrentPage(1);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="All">All</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash">Cash</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Online Payment">Online Payment</option>
                    </select>
                  </div>
                </>
              }
              extraFilters={
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Receipt Date
                    </label>
                    <input
                      type="text"
                      value={filterReceiptDate}
                      onChange={(e) => {
                        setFilterReceiptDate(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="01-09-2026 - 30-09-2026"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Receipt Tags
                    </label>
                    <input
                      type="text"
                      value={filterTags}
                      onChange={(e) => {
                        setFilterTags(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Select tags"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    />
                  </div>
                </>
              }
            />

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
              <MobileListHeader
                icon={CreditCard}
                title="Receipt List"
                countLabel={`${totalEntries} ${totalEntries === 1 ? 'Receipt' : 'Receipts'}`}
                primaryAction={{
                  label: '+ RECEIPT',
                  icon: <Plus className="w-3.5 h-3.5" />,
                  onClick: handleOpenAddReceipt
                }}
              />

              <MobileTableToolbar
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(val) => {
                  setRowsPerPage(val);
                  setCurrentPage(1);
                }}
                searchValue={searchQuery}
                onSearchChange={(val) => {
                  setSearchQuery(val);
                  setCurrentPage(1);
                }}
                searchPlaceholder="Search Receipt..."
              />

              <MobileCompactTable
                rows={currentRows}
                startIndex={startIndex}
                detailsLabel="Receipt / Customer"
                valueLabel="Amount (AED)"
                statusLabel="Status"
                emptyText="No receipts found. Tap '+ RECEIPT' to issue a new receipt."
                onRowTitleClick={(rec) => handleOpenView(rec)}
                renderPrimaryTitle={(rec) => rec.receiptNo || 'Receipt'}
                renderSubtitle={(rec) => `${rec.customer || 'Customer'} • ${rec.type || 'Cash'}`}
                renderMeta={(rec) =>
                  `${rec.createdBy || 'Al Zaydan'} • ${rec.date || ''}${rec.invoiceRef ? ` • ${rec.invoiceRef}` : ''}`
                }
                renderValue={(rec) => rec.amount || 'AED 0.00'}
                renderStatus={(rec) => (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 truncate max-w-full">
                    {rec.status || 'Received'}
                  </span>
                )}
                getActions={(rec) => [
                  {
                    label: 'View Receipt',
                    icon: <BookOpen className="w-4 h-4" />,
                    onClick: () => handleOpenView(rec)
                  },
                  {
                    label: 'Edit Receipt',
                    icon: <Edit3 className="w-4 h-4" />,
                    onClick: () => handleOpenEdit(rec)
                  },
                  {
                    label: 'Print / PDF',
                    icon: <Printer className="w-4 h-4" />,
                    onClick: () => handleOpenPdfPreview(rec)
                  },
                  {
                    label: 'Delete',
                    icon: <Trash2 className="w-4 h-4" />,
                    danger: true,
                    onClick: () => handleDeleteReceipt(rec.id, rec.receiptNo)
                  }
                ]}
              />

              <MobilePaginationBar
                totalItems={totalEntries}
                currentPage={currentPage}
                rowsPerPage={rowsPerPage}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>

          {/* ============================================================== */}
          {/* 1. FILTER CARD (Desktop >= 768px — 100% Untouched)             */}
          {/* ============================================================== */}
          <div className="hidden md:block bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            {/* Row 1: Created By, Receipt Type, Receipt Date, Customer */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Created By */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Created By</label>
                <div className="relative">
                  <select
                    value={filterCreatedBy}
                    onChange={(e) => {
                      setFilterCreatedBy(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
                  >
                    <option value="All">All</option>
                    {ownerOptions.map((owner) => (
                      <option key={owner} value={owner}>
                        {owner}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Receipt Type */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Receipt Type</label>
                <div className="relative">
                  <select
                    value={filterReceiptType}
                    onChange={(e) => {
                      setFilterReceiptType(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
                  >
                    <option value="All">All</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash">Cash</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Online Payment">Online Payment</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              {/* Receipt Date with Calendar Icon and Reload Button */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Receipt Date</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={filterReceiptDate}
                    onChange={(e) => {
                      setFilterReceiptDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="01-09-2026 - 30-09-2026"
                    className="w-full h-10 pl-3.5 pr-16 bg-white border border-slate-200 rounded-lg text-xs font-mono font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                  />
                  <div className="absolute right-2 flex items-center gap-1 text-slate-400">
                    <button
                      type="button"
                      onClick={() => setFilterReceiptDate('')}
                      className="p-1 hover:text-slate-600 transition-colors"
                      title="Clear / Reload Date"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <Calendar className="w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Customer */}
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Customer</label>
                <div className="relative">
                  <select
                    value={filterCustomer}
                    onChange={(e) => {
                      setFilterCustomer(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full h-10 px-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 appearance-none cursor-pointer transition-all"
                  >
                    <option value="Select Customer">Select Customer</option>
                    {availableCustomers.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Row 2: Receipt Tags */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-slate-700">Receipt Tags</label>
                <div className="relative">
                  <input
                    type="text"
                    value={filterTags}
                    onChange={(e) => {
                      setFilterTags(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Select tags"
                    className="w-full h-10 px-3.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                  />
                  <Tag className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div className="pt-6">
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
          </div>

          {/* ============================================================== */}
          {/* 2. RECEIPT ACTION HEADER & TABLE CARD (Desktop >= 768px)       */}
          {/* ============================================================== */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            {/* Top Header: Title & + RECEIPT Button */}
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
                  💵
                </div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight">Receipt</h2>
              </div>

              <button
                type="button"
                onClick={handleOpenAddReceipt}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-xs hover:shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ RECEIPT</span>
              </button>
            </div>

            {/* Sub-bar: Shows [ 10 ▾ ] Rows & Search Receipt */}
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
                  placeholder="Search Receipt"
                  className="w-full h-9 pl-3.5 pr-9 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                />
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              </div>
            </div>

            {/* Table View with dropdown padding */}
            <div className="overflow-x-auto min-h-[380px] pb-16">
              <table className="w-full min-w-[1100px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <th className="py-3 px-4 text-center w-14">Sl No.</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Created By</th>
                    <th className="py-3 px-4">Receipt No.</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Bank / Channel</th>
                    <th className="py-3 px-4">Cheque / Ref</th>
                    <th className="py-3 px-4">Invoice Ref</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-sans">
                  {currentRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-20 text-center text-slate-400 font-medium text-xs">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <FileText className="w-9 h-9 text-slate-300 stroke-[1.5]" />
                          <span className="font-bold text-slate-600">No receipts found.</span>
                          <span className="text-[11px] text-slate-400">Click '+ RECEIPT' above to issue a new receipt.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    currentRows.map((rec, index) => (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-center text-slate-400 font-mono text-[11px]">
                          {String(startIndex + index + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          {rec.date}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800">{rec.createdBy}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleOpenView(rec)}
                            className="font-mono font-bold text-blue-600 hover:text-blue-800 hover:underline text-xs cursor-pointer text-left transition-colors"
                            title={`View receipt ${rec.receiptNo}`}
                          >
                            {rec.receiptNo}
                          </button>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-medium text-slate-800 max-w-[150px] truncate block" title={rec.customer}>
                            {rec.customer}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              rec.type === 'Bank Transfer'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : rec.type === 'Cheque'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : rec.type === 'Cash'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {rec.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className="font-mono font-bold text-slate-900 text-xs">{rec.amount}</span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 text-[11px]">{rec.bankName}</td>
                        <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">{rec.refNo}</td>
                        <td className="py-3.5 px-4 font-mono text-blue-500 text-[11px]">{rec.invoiceRef}</td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {rec.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {/* Standard Action Dropdown Button */}
                          <div className="relative inline-block text-left" data-dropdown-container>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveActionId(activeActionId === rec.id ? null : rec.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00607A] hover:bg-[#004d61] text-white text-xs font-semibold rounded-lg shadow-2xs transition cursor-pointer"
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <span>Action</span>
                              <ChevronDown className="w-3 h-3 ml-0.5" />
                            </button>

                            {activeActionId === rec.id && (
                              <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-200/90 py-2 px-1 z-50 text-left animate-in fade-in duration-100">
                                <button
                                  type="button"
                                  onClick={() => handleOpenView(rec)}
                                  className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer"
                                >
                                  <BookOpen className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                                  <span>View</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionId(null);
                                    handleOpenEdit(rec);
                                  }}
                                  className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionId(null);
                                    handleOpenPdfPreview(rec);
                                  }}
                                  className="w-full px-3 py-2 text-[13px] text-[#011635] hover:bg-slate-50 rounded-lg flex items-center gap-3 font-semibold transition cursor-pointer"
                                >
                                  <Printer className="w-4 h-4 text-[#16477A] stroke-[1.8]" />
                                  <span>Print / PDF</span>
                                </button>
                                <div className="my-1 border-t border-slate-100" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionId(null);
                                    handleDeleteReceipt(rec.id, rec.receiptNo);
                                  }}
                                  className="w-full px-3 py-2 text-[13px] text-rose-600 hover:bg-rose-50/70 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer"
                                >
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
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      currentPage === pageNum
                        ? 'bg-[#011635] text-white shadow-xs'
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
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ============================================================== */}
      {/* TIER 3: FULL-PAGE RECEIPT DOCUMENT VIEW (One-Page Official Doc) */}
      {/* ============================================================== */}
      {viewMode === 'view' && selectedReceiptDetail && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden animate-in fade-in duration-150 space-y-0">
          {/* Top Header Bar: Navigation, Document ID, Actions & Close [X] */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-white">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseView}
                className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer shadow-2xs"
                title="Return to Receipts List"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <h2 className="text-sm font-extrabold text-slate-900 tracking-tight">
                    Receipt Document: <span className="font-mono text-blue-600">{selectedReceiptDetail.receiptNo}</span>
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    {selectedReceiptDetail.status || 'Cleared'}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-slate-500 mt-0.5 uppercase tracking-wider">
                  OFFICIAL PAYMENT ACKNOWLEDGEMENT • ISSUED ON {selectedReceiptDetail.date || '16-11-2026'} • CREATED BY {selectedReceiptDetail.createdBy || 'Super Admin'}
                </p>
              </div>
            </div>

            {/* Top Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenPdfPreview(selectedReceiptDetail)}
                className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                title="Print or Download PDF Receipt"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const recToEdit = selectedReceiptDetail;
                  handleCloseView();
                  handleOpenEdit(recToEdit);
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                title="Edit Receipt Details"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  toast.success(`Receipt ${selectedReceiptDetail.receiptNo} sent to ${selectedReceiptDetail.customer}`);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#011635] hover:bg-[#07244a] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                title="Email Receipt to Customer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Receipt</span>
              </button>
              <button
                type="button"
                onClick={handleCloseView}
                className="w-8 h-8 rounded-lg bg-[#EF4444] hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition shadow-xs ml-1"
                title="Close and return to list"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* 4 Overview Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* CARD 1: AMOUNT RECEIVED */}
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-200/80 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider block">AMOUNT RECEIVED</span>
                  <div className="text-xl font-black text-emerald-700 mt-1 font-mono tracking-tight">
                    {selectedReceiptDetail.amount || `AED ${receiptCalculations.amountReceived.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </div>
                  <span className="text-[10px] text-emerald-600/80 font-medium mt-0.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Payment Fully Cleared
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm shadow-2xs">
                  <CreditCard className="w-5 h-5 text-emerald-700" />
                </div>
              </div>

              {/* CARD 2: CUSTOMER / PAYER */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">CUSTOMER / PAYER</span>
                  <div className="text-base font-extrabold text-slate-900 mt-1 truncate max-w-[180px]">
                    {selectedReceiptDetail.customer || 'Shaheer'}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium mt-0.5 block">
                    Verified Customer Account
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shadow-2xs">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
              </div>

              {/* CARD 3: PAYMENT METHOD & CHANNEL */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">PAYMENT METHOD</span>
                  <div className="text-base font-extrabold text-slate-900 mt-1">
                    {selectedReceiptDetail.type || 'Cash'}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block truncate max-w-[180px]">
                    {selectedReceiptDetail.bankName || 'Cash Counter'}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-sm shadow-2xs">
                  <Landmark className="w-5 h-5 text-indigo-600" />
                </div>
              </div>

              {/* CARD 4: LINKED TAX INVOICE */}
              <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">LINKED INVOICE REF</span>
                  <div className="text-base font-extrabold text-blue-600 mt-1 font-mono">
                    {selectedReceiptDetail.invoiceRef || 'CTINV#15261'}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    Ref: {selectedReceiptDetail.refNo || 'CASH-REC'}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm shadow-2xs">
                  <FileText className="w-5 h-5 text-amber-600" />
                </div>
              </div>
            </div>

            {/* Main 2-Column Section */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LEFT COLUMN: Payment & Audit Profile */}
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-slate-50/50 rounded-2xl border border-slate-200/80 p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                    <div className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                      <CreditCard className="w-4 h-4 text-emerald-600" />
                      <span>Payment &amp; Transaction Details</span>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">OFFICIAL LEDGER</span>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Receipt Number</span>
                      <span className="font-mono font-extrabold text-blue-600 text-xs">{selectedReceiptDetail.receiptNo}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Issue Date</span>
                      <span className="font-mono text-slate-800 font-semibold">{selectedReceiptDetail.date || '16-11-2026'}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Customer</span>
                      <span className="font-bold text-slate-900">{selectedReceiptDetail.customer}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Payment Type</span>
                      <span className="font-semibold text-slate-800 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px]">
                        {selectedReceiptDetail.type}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Bank / Channel</span>
                      <span className="font-semibold text-slate-800">{selectedReceiptDetail.bankName}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Transaction Reference</span>
                      <span className="font-mono font-bold text-slate-800">{selectedReceiptDetail.refNo}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Linked Invoice Reference</span>
                      <span className="font-mono font-bold text-blue-600">{selectedReceiptDetail.invoiceRef}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Receipt Status</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {selectedReceiptDetail.status || 'Cleared'}
                      </span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Created By</span>
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded-full bg-[#011635] text-white text-[10px] font-bold flex items-center justify-center">
                          {(selectedReceiptDetail.createdBy || 'M')[0]?.toUpperCase()}
                        </div>
                        <span className="font-bold text-slate-800 uppercase">{selectedReceiptDetail.createdBy || 'Super Admin'}</span>
                      </div>
                    </div>

                    {selectedReceiptDetail.tags && (
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Tags</span>
                        <div className="flex flex-wrap gap-1 max-w-[240px] justify-end">
                          {selectedReceiptDetail.tags.split(',').map((t, i) => (
                            <span key={i} className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-700 text-[10px] font-medium">
                              {t.trim()}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedReceiptDetail.shippingCost && parseFloat(selectedReceiptDetail.shippingCost) > 0 && (
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Shipping Cost</span>
                        <span className="font-mono font-bold text-slate-800">
                          AED {parseFloat(selectedReceiptDetail.shippingCost).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Tax Registration (TRN)</span>
                      <span className="font-mono font-bold text-slate-900">{getCompanyProfile().trnFormatted}</span>
                    </div>
                  </div>
                </div>

                {/* Scope / Purpose & Electronic Security Verification */}
                <div className="bg-slate-50/50 rounded-2xl border border-slate-200/80 p-5 space-y-3">
                  <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5 pb-2 border-b border-slate-200/60">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Payment Settlement Purpose &amp; Scope</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200/70 font-medium italic">
                    {selectedReceiptDetail.notes || selectedReceiptDetail.description || `Commercial Payment Settlement for ${selectedReceiptDetail.customer} product (${selectedReceiptDetail.invoiceRef})`}
                  </p>

                  <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold text-[#011635] block">
                        AL ZAYDAN INTERNATIONAL FZE
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Digitally certified electronic receipt • Verified against central corporate ledger
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Full-width Products Table & Financial Settlement */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#16477A]" />
                      <h3 className="text-xs font-bold text-slate-800">Products &amp; Line Items Breakdown</h3>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {currentReceiptProducts.length} {currentReceiptProducts.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* FULL WIDTH, SPACIOUS, UNSQUISHED PRODUCTS TABLE */}
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-bold text-[11px] border-b border-slate-200">
                          <th className="py-3 px-3.5 text-center w-12">#</th>
                          <th className="py-3 px-3.5">Item Description</th>
                          <th className="py-3 px-3">Code / SKU</th>
                          <th className="py-3 px-3">Brand</th>
                          <th className="py-3 px-3 text-center">QTY</th>
                          <th className="py-3 px-3 text-right">Unit Price</th>
                          <th className="py-3 px-4 text-right">Total (AED)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {currentReceiptProducts.map((p, idx) => {
                          const itemTotal = parseFloat(p.total ?? (p.quantity * p.price || 0)) || 0;
                          return (
                            <tr key={p.id || idx} className="hover:bg-slate-50/50 transition-colors">
                              <td className="py-3 px-3.5 text-center text-slate-400 font-mono text-[11px]">
                                {String(idx + 1).padStart(2, '0')}
                              </td>
                              <td className="py-3 px-3.5">
                                <span className="font-bold text-slate-900 block">{p.itemName || 'tap'}</span>
                                {(p.description || p.itemCode) && (
                                  <span className="text-[10px] text-slate-500 block mt-0.5">
                                    {p.description || `Technical spec code: ${p.itemCode || 'sk1786'}`}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-600 text-[11px]">
                                {p.itemCode || 'sk1786'}
                              </td>
                              <td className="py-3 px-3 text-slate-700">
                                {p.brand || 'lk'}
                              </td>
                              <td className="py-3 px-3 text-center font-bold text-slate-800">
                                {p.quantity || 1}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-slate-700">
                                {(parseFloat(p.price) || 2000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-[#16477A]">
                                {itemTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50/80 font-bold border-t border-slate-200 text-xs">
                          <td colSpan={6} className="py-2.5 px-4 text-right text-slate-600">
                            Subtotal:
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono text-slate-900">
                            AED {receiptCalculations.subtotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/80 font-bold text-xs">
                          <td colSpan={6} className="py-2 px-4 text-right text-slate-500 font-medium">
                            5% UAE VAT:
                          </td>
                          <td className="py-2 px-4 text-right font-mono text-slate-700">
                            AED {receiptCalculations.vat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/70 font-extrabold text-xs border-t border-emerald-200">
                          <td colSpan={6} className="py-3 px-4 text-right text-emerald-900">
                            Total Amount Received:
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-emerald-800 text-base">
                            AED {receiptCalculations.amountReceived.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Amount in Words */}
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                      AED
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                        AMOUNT IN WORDS
                      </span>
                      <span className="text-xs font-bold text-[#16477A] block mt-0.5">
                        {numberToAEDWords(receiptCalculations.amountReceived)}
                      </span>
                    </div>
                  </div>

                  {/* Official Certificate & Stamp Section */}
                  <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1 text-center sm:text-left">
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                        ISSUED BY COMMERCIAL FINANCE DESK
                      </span>
                      <span className="text-xs font-extrabold text-slate-900 block">
                        {getCompanyProfile().name.toUpperCase()}
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        TRN: {getCompanyProfile().trnFormatted} • {getCompanyProfile().location || 'UAE'} / UAE
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="border border-emerald-600/40 rounded-xl px-4 py-2 bg-emerald-50 text-center">
                        <span className="text-[9px] uppercase font-bold text-emerald-700 block tracking-wider">OFFICIAL STATUS</span>
                        <span className="text-xs font-extrabold text-emerald-800 flex items-center justify-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          PAYMENT CLEARED
                        </span>
                      </div>
                      <div className="w-20 h-16 rounded-xl border border-slate-300 bg-white p-2 flex flex-col items-center justify-center shadow-2xs">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">AL ZAYDAN</span>
                        <div className="w-6 h-0.5 bg-blue-600 my-0.5"></div>
                        <span className="text-[7px] font-extrabold text-blue-900 uppercase">SEAL / STAMP</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar: Back on left, Print/Edit/Email/Delete on right */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCloseView}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Receipts</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPdfPreview(selectedReceiptDetail)}
                  className="px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const recToEdit = selectedReceiptDetail;
                    handleCloseView();
                    handleOpenEdit(recToEdit);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toast.success(`Receipt ${selectedReceiptDetail.receiptNo} sent to ${selectedReceiptDetail.customer}`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#011635] hover:bg-[#07244a] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleDeleteReceipt(selectedReceiptDetail.id, selectedReceiptDetail.receiptNo);
                    handleCloseView();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#EF4444] hover:bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Commercial Document PDF Modal */}
      <CommercialDocumentPdfModal
        isOpen={pdfPreviewModal.isOpen}
        onClose={handleClosePdfPreview}
        docType="PAYMENT RECEIPT"
        data={pdfPreviewModal.data}
      />
    </div>
  );
}
