import React, { useState, useMemo, useEffect } from 'react';
import { getDefaultVatRate, getCompanyProfile } from '../../../utils/systemSettings';
import {
  FileText,
  Search,
  RotateCw,
  Plus,
  Settings,
  Printer,
  Trash2,
  X,
  ArrowLeft,
  CreditCard,
  Package,
  ChevronDown,
  Edit3,
  Landmark,
  BookOpen,
  Info,
  Image as ImageIcon,
  Truck
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredUsers, getCurrentUserName } from '../../../utils/userDirectory';
import { getNextDocumentSequence } from '../../../utils/salesUtils';
import TaxInvoiceForm from './TaxInvoiceForm';
import { computeInvoiceTotals, fmtAED, todayPlusDays, UAE_LOCATIONS } from '../../../utils/taxInvoiceUtils';
import CommercialDocumentPdfModal, { numberToAEDWords, computeDocumentFinancials, cleanField } from '../../../components/CommercialDocumentPdfModal';
import {
  MobileFilterCard,
  MobileListHeader,
  MobileTableToolbar,
  MobileCompactTable,
  MobilePaginationBar
} from '../../../components/mobile/MobileListPrimitives';
import {
  fetchInvoicesFromApi,
  saveInvoiceToApi,
  deleteInvoiceFromApi,
  fetchOpportunitiesFromApi,
  fetchQuotationsFromApi,
  fetchOrdersFromApi,
  fetchCustomersFromApi,
  fetchContactsFromApi
} from '../../../api/crmApi';

export default function TaxInvoiceView({
  employees = [],
  customers = [],
  opportunities = [],
  quotations = [],
  orders = [],
  invoices: propInvoices,
  setInvoices: propSetInvoices,
  resetKey = 0,
  onViewModeChange = null,
  onCreateDeliveryNote = null
}) {
  // Mode: 'list' (Matching Reference Image 2) | 'create' (Matching Reference Image 3)
  const [viewMode, setViewMode] = useState('list');
  const [isSubmittingInvoice, setIsSubmittingInvoice] = useState(false);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    onViewModeChange?.(viewMode);
  }, [viewMode, resetKey, onViewModeChange]);

  // Sub-ribbon tab (Image 2: [📄 Invoice] [📋 Payment Followup])
  const [subTab, setSubTab] = useState('Invoice'); // 'Invoice' | 'Payment Followup'

  // Filter States (Image 2: 3 Rows)
  const [filterOwner, setFilterOwner] = useState('All Owners');
  const [filterDateRange, setFilterDateRange] = useState('All Month & Year');
  const [filterCustomer, setFilterCustomer] = useState('Select Customer');
  const [filterOppOrder, setFilterOppOrder] = useState('Select Opportunity/Order');

  const [filterBizOpp, setFilterBizOpp] = useState('Select');
  const [filterProductService, setFilterProductService] = useState('Select Product/Service');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('All');
  const [filterInvoiceType, setFilterInvoiceType] = useState('Select Invoice Type');

  const [filterOrderType, setFilterOrderType] = useState('All');

  // Sub-controls
  const [searchQuery, setSearchQuery] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState(null);
  const [isDetailFullScreen, setIsDetailFullScreen] = useState(false);
  const [pdfPreviewModal, setPdfPreviewModal] = useState({ isOpen: false, data: null });
  const [activeActionId, setActiveActionId] = useState(null);
  const [editingInvoiceId, setEditingInvoiceId] = useState(null);
  // Reset to the list when the Sales tab is clicked again. This must come after
  // the useState hooks it calls, or the page crashes ("Cannot access ... before initialization").
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setViewMode('list');
    setSelectedInvoiceDetail(null);
    setEditingInvoiceId(null);
  }

  // Invoice plus the Bill To details from the customer record (used by the PDF and the delivery note).
  const withCustomerDetails = (invoice) => {
    // Fill Bill To details from the real customer record / its primary contact
    // when the invoice itself does not carry them. Nothing is invented.
    const custKey = String(invoice.customer || invoice.customerName || '').trim().toLowerCase();
    const custRec = custKey
      ? (apiCustomers || []).find((c) => String(c.name || c.customerName || c.company || '').trim().toLowerCase() === custKey)
      : null;
    const custContacts = custKey
      ? (apiContacts || []).filter((ct) => String(ct.customerName || '').trim().toLowerCase() === custKey)
      : [];
    const primaryContact = custContacts.find((ct) => ct.isPrimary) || custContacts[0] || null;
    const savedAttention = cleanField(invoice.attention);
    const attention = savedAttention || cleanField(primaryContact?.name) || cleanField(custRec?.primaryContact) || '';
    const contactFromInvoice = savedAttention
      ? custContacts.find((ct) => String(ct.name || '').trim().toLowerCase() === savedAttention.toLowerCase())
      : primaryContact;
    const mobile = cleanField(invoice.mobile) || cleanField(contactFromInvoice?.mobile) || cleanField(custRec?.contactPhone) || cleanField(custRec?.phone) || '';
    const customerAddress = invoice.customerAddress || custRec?.address || custRec?.location || '';
    return { ...invoice, attention, mobile, customerAddress, trn: invoice.trn || custRec?.trn || '' };
  };

  const handleOpenPdfPreview = (invoice) => {
    if (!invoice) return;
    setPdfPreviewModal({ isOpen: true, data: withCustomerDetails(invoice) });
  };

  const handleCreateDeliveryNote = (invoice) => {
    if (!invoice || !onCreateDeliveryNote) return;
    onCreateDeliveryNote(withCustomerDetails(invoice));
  };
  const handleClosePdfPreview = () => setPdfPreviewModal({ isOpen: false, data: null });

  const handleOpenView = (item) => {
    setSelectedInvoiceDetail(item);
    setViewMode('view');
    setActiveActionId(null);
  };

  const handleCloseView = () => {
    setSelectedInvoiceDetail(null);
    setViewMode('list');
  };

  const currentInvoiceProducts = useMemo(() => {
    if (!selectedInvoiceDetail) return [];
    if (selectedInvoiceDetail.products && selectedInvoiceDetail.products.length > 0) {
      return selectedInvoiceDetail.products;
    }
    const { gross } = computeDocumentFinancials(selectedInvoiceDetail);
    return [
      {
        id: 1,
        itemName: selectedInvoiceDetail.description || 'Commercial Supply',
        itemCode: '',
        brand: '',
        quantity: 1,
        price: gross,
        total: gross
      }
    ];
  }, [selectedInvoiceDetail]);

  const invoiceProductsCalculated = useMemo(() => {
    if (!selectedInvoiceDetail) return { sub: 0, vat: 0, tot: 0 };
    const f = computeDocumentFinancials(selectedInvoiceDetail);
    return { sub: f.netAmt, vat: f.vatAmt, tot: f.totalAmt };
  }, [selectedInvoiceDetail]);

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

  const defaultOwner = getCurrentUserName();

  const ownerOptions = useMemo(() => {
    const names = [];
    availableUsers.forEach((u) => {
      if (u.name && !names.includes(u.name)) names.push(u.name);
    });
    return names.length > 0 ? names : ['MUHAMMED RISWAN', 'Super Admin'];
  }, [availableUsers]);

  const [apiOpportunities, setApiOpportunities] = useState(() => (Array.isArray(opportunities) ? opportunities : []));
  const [apiQuotations, setApiQuotations] = useState(() => (Array.isArray(quotations) ? quotations : []));
  const [apiOrders, setApiOrders] = useState(() => (Array.isArray(orders) ? orders : []));
  const [apiCustomers, setApiCustomers] = useState(() => (Array.isArray(customers) ? customers : []));
  const [apiContacts, setApiContacts] = useState([]);

  useEffect(() => {
    fetchOpportunitiesFromApi().then((d) => Array.isArray(d) && setApiOpportunities(d)).catch(() => {});
    fetchQuotationsFromApi().then((d) => Array.isArray(d) && setApiQuotations(d)).catch(() => {});
    fetchOrdersFromApi().then((d) => Array.isArray(d) && setApiOrders(d)).catch(() => {});
    fetchCustomersFromApi().then((d) => Array.isArray(d) && setApiCustomers(d)).catch(() => {});
    fetchContactsFromApi().then((d) => Array.isArray(d) && setApiContacts(d)).catch(() => {});
  }, []);

  // Combined opportunities from props and Cloudflare D1 (Zero Mock Data)
  const availableOpportunities = useMemo(() => {
    const map = new Map();
    if (Array.isArray(opportunities)) {
      opportunities.forEach((o) => {
        const key = o.code || o.opportunityNumber || o.name || String(o.id);
        if (key) map.set(key, o);
      });
    }
    apiOpportunities.forEach((po) => {
      const key = po.code || po.opportunityNumber || po.name || String(po.id);
      if (key) map.set(key, po);
    });
    return Array.from(map.values());
  }, [opportunities, apiOpportunities]);

  const availableQuotations = useMemo(() => apiQuotations, [apiQuotations]);
  const availableOrders = useMemo(() => apiOrders, [apiOrders]);

  // Combined customers from props, Cloudflare D1, and linked commercial pipeline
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
    availableOrders.forEach((o) => addCust(o.customer || o.customerName));
    availableQuotations.forEach((q) => addCust(q.customer || q.customerName));
    availableOpportunities.forEach((opp) => addCust(opp.customer || opp.customerName));

    return list;
  }, [customers, apiCustomers, availableOrders, availableQuotations, availableOpportunities]);

  const oppOrderOptions = useMemo(() => {
    const list = [];
    const seen = new Set();
    const addOpt = (val) => {
      if (!val) return;
      const clean = String(val).trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      list.push(clean);
    };

    availableOrders.forEach((o) => {
      const num = o.orderNo || o.orderNumber;
      const cust = o.customer || o.customerName;
      const opp = o.opportunity || o.bizOpp || 'Order';
      if (num) addOpt(`${num}${cust ? ` - ${opp} (${cust})` : ''}`);
    });

    availableQuotations.forEach((q) => {
      const num = q.quotationNo || q.quotationNumber;
      const cust = q.customer || q.customerName;
      const opp = q.opportunity || 'Quotation';
      if (num) addOpt(`${num}${cust ? ` - ${opp} (${cust})` : ''}`);
    });

    availableOpportunities.forEach((opp) => {
      const num = opp.code || opp.opportunityNumber;
      const name = opp.name || opp.title;
      const cust = opp.customer || opp.customerName;
      if (num && name) addOpt(`${num} - ${name}${cust ? ` (${cust})` : ''}`);
      else if (name) addOpt(name);
    });

    return list;
  }, [availableOrders, availableQuotations, availableOpportunities]);

  // Live Tax Invoices (Initialized immediately from Dashboard cache + synced with Cloudflare D1)
  const [invoices, setInvoices] = useState(() => (Array.isArray(propInvoices) && propInvoices.length > 0 ? propInvoices : []));

  useEffect(() => {
    if (typeof propSetInvoices === 'function') {
      propSetInvoices(invoices);
    }
  }, [invoices, propSetInvoices]);

  // Sync from Cloudflare D1 on mount (Single Source of Truth)
  useEffect(() => {
    fetchInvoicesFromApi()
      .then((apiInvs) => {
        if (Array.isArray(apiInvs)) {
          setInvoices(apiInvs);
        }
      })
      .catch(() => {});
  }, []);

  // Add / Edit Tax Invoice form state (rendered by TaxInvoiceForm)
  const buildEmptyInvoiceForm = (invoiceNumber) => ({
    invoiceNumber: invoiceNumber || 'CTINV#15259',
    customer: '',
    customerPhone: '',
    customerTrn: '',
    customerAddress: '',
    customerLocation: '',
    customerEmail: '',
    customFields: [],
    opportunityOrder: '',
    lpoDate: '',
    referenceNumber: '',
    amount: '',
    vatRate: getDefaultVatRate(),
    vatType: 'With VAT',
    paymentLocation: 'Dubai',
    invoiceDate: todayPlusDays(0),
    invoiceDueDate: todayPlusDays(7),
    lpoNumber: '',
    invoiceType: 'Standard Tax Invoice',
    discountType: 'AED',
    discountValue: '',
    adjustment: '',
    advancePaid: '',
    attention: '',
    description: '',
    productImage1: null,
    productImage2: null,
    products: []
  });

  const [addInvoiceForm, setAddInvoiceForm] = useState(() => buildEmptyInvoiceForm());

  // Full customer records (phone, address, TRN) from props + Cloudflare D1
  const customerRecords = useMemo(() => {
    const byName = new Map();
    const add = (c) => {
      const name = String(c?.name || c?.customerName || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const prev = byName.get(key) || { name };
      byName.set(key, {
        ...prev,
        phone: prev.phone || c.phone || c.mobile || c.businessMobile || '',
        trn: prev.trn || c.trn || c.trnNumber || '',
        address: prev.address || c.address || c.billingAddress || '',
        location: prev.location || c.location || c.emirate || c.city || '',
        email: prev.email || c.email || '',
        contact: prev.contact || c.primaryContact || c.contactPerson || ''
      });
    };
    (Array.isArray(customers) ? customers : []).forEach(add);
    apiCustomers.forEach(add);
    availableCustomers.forEach(add);
    return Array.from(byName.values());
  }, [customers, apiCustomers, availableCustomers]);

  const invoiceOrderGroups = useMemo(
    () => ({
      orders: availableOrders
        .map((o) => {
          const value = o.orderNo || o.orderNumber;
          return value ? { value, label: `${value} - ${o.opportunity || 'Order'} (${o.customer || o.customerName || 'Client'})` } : null;
        })
        .filter(Boolean),
      quotations: availableQuotations
        .map((q) => {
          const value = q.quotationNo || q.quotationNumber;
          return value ? { value, label: `${value} - ${q.opportunity || 'Quotation'} (${q.customer || q.customerName || 'Client'})` } : null;
        })
        .filter(Boolean),
      opportunities: availableOpportunities
        .map((opp) => {
          const value = opp.code || opp.opportunityNumber || opp.name;
          return value ? { value, label: `${opp.code ? `${opp.code} - ` : ''}${opp.name} (${opp.customer || 'Client'})` } : null;
        })
        .filter(Boolean)
    }),
    [availableOrders, availableQuotations, availableOpportunities]
  );

  // Normalise line items coming from an order / quotation / opportunity
  const normaliseLineItems = (prods) =>
    (Array.isArray(prods) ? prods : []).map((p, i) => {
      const quantity = parseFloat(p.quantity) || 1;
      const price = parseFloat(String(p.price ?? p.unitPrice ?? '0').replace(/[^0-9.-]/g, '')) || 0;
      return {
        ...p,
        id: p.id || `line-${Date.now()}-${i}`,
        quantity,
        price,
        total: Math.round(quantity * price * 100) / 100
      };
    });

  const customerDetailsPatch = (name) => {
    const rec = customerRecords.find((c) => c.name.toLowerCase() === String(name || '').trim().toLowerCase());
    if (!rec) return {};
    return {
      customerPhone: rec.phone || '',
      customerTrn: rec.trn || '',
      customerAddress: rec.address || '',
      customerLocation: UAE_LOCATIONS.find((l) => String(rec.location || '').toLowerCase().includes(l.toLowerCase())) || rec.location || '',
      customerEmail: rec.email || ''
    };
  };

  // When a customer is picked: fill their contact details, and pull items from
  // their latest order / quotation / opportunity only if no items were added yet.
  const handleCustomerSelectInInvoice = (customerName) => {
    if (!customerName) {
      setAddInvoiceForm((prev) => ({ ...prev, customer: '' }));
      return;
    }
    const custLower = customerName.toLowerCase().trim();
    const matchedOrder = availableOrders.find((o) => (o.customer || o.customerName || '').toLowerCase().trim() === custLower);
    const matchedQuotation = availableQuotations.find((q) => (q.customer || q.customerName || '').toLowerCase().trim() === custLower);
    const matchedOpp = availableOpportunities.find((op) => (op.customer || op.customerName || '').toLowerCase().trim() === custLower);
    const source = [matchedOrder, matchedQuotation, matchedOpp].find((s) => Array.isArray(s?.products) && s.products.length > 0);
    const sourceRef = source
      ? source.orderNo || source.orderNumber || source.quotationNo || source.quotationNumber || source.code || source.opportunityNumber || source.name || ''
      : '';
    const attention =
      matchedOrder?.contactPerson || matchedOrder?.pointOfContact || matchedQuotation?.contactPerson || matchedQuotation?.pointOfContact || matchedOpp?.contactPerson || matchedOpp?.pointOfContact || customerRecords.find((c) => c.name.toLowerCase() === custLower)?.contact || '';

    setAddInvoiceForm((prev) => {
      const useSource = source && (!prev.products || prev.products.length === 0);
      return {
        ...prev,
        customer: customerName,
        ...customerDetailsPatch(customerName),
        attention: prev.attention || attention,
        ...(useSource
          ? {
              products: normaliseLineItems(source.products),
              opportunityOrder: prev.opportunityOrder || sourceRef,
              referenceNumber: prev.referenceNumber || sourceRef,
              lpoNumber: prev.lpoNumber || source.lpoNumber || ''
            }
          : {})
      };
    });
    if (source && (!addInvoiceForm.products || addInvoiceForm.products.length === 0)) {
      toast.success(`Filled items for ${customerName} from ${sourceRef || 'their latest order'}`);
    }
  };

  // When an Opportunity / Order / Quotation is picked: load its customer and items
  const handleOrderSelectInInvoice = (orderNoOrOpp) => {
    if (!orderNoOrOpp) {
      setAddInvoiceForm((prev) => ({ ...prev, opportunityOrder: '' }));
      return;
    }
    const key = orderNoOrOpp.split(' - ')[0].trim();
    const matchedOrder = availableOrders.find((o) => [o.orderNo, o.orderNumber].includes(key) || [o.orderNo, o.orderNumber].includes(orderNoOrOpp));
    const matchedQuotation = !matchedOrder
      ? availableQuotations.find((q) => [q.quotationNo, q.quotationNumber].includes(key) || [q.quotationNo, q.quotationNumber].includes(orderNoOrOpp))
      : null;
    const matchedOpp = !matchedOrder && !matchedQuotation
      ? availableOpportunities.find((op) => [op.name, op.code, op.opportunityNumber].includes(key) || [op.name, op.code].includes(orderNoOrOpp))
      : null;
    const src = matchedOrder || matchedQuotation || matchedOpp;
    if (!src) {
      setAddInvoiceForm((prev) => ({ ...prev, opportunityOrder: orderNoOrOpp }));
      return;
    }
    const ref = src.orderNo || src.orderNumber || src.quotationNo || src.quotationNumber || src.code || src.opportunityNumber || src.name || orderNoOrOpp;
    const customerName = src.customer || src.customerName || '';
    const items = normaliseLineItems(src.products);
    const fallbackAmount = parseFloat(String(src.rawTotal ?? src.amount ?? '').replace(/[^0-9.]/g, '')) || 0;

    setAddInvoiceForm((prev) => ({
      ...prev,
      opportunityOrder: ref,
      customer: customerName || prev.customer,
      ...(customerName ? customerDetailsPatch(customerName) : {}),
      referenceNumber: ref,
      lpoNumber: src.lpoNumber || prev.lpoNumber,
      lpoDate: src.lpoDate || prev.lpoDate,
      attention: src.contactPerson || src.pointOfContact || prev.attention,
      products: items.length > 0 ? items : prev.products,
      amount: items.length === 0 && (!prev.products || prev.products.length === 0) && fallbackAmount ? String(fallbackAmount.toFixed(2)) : prev.amount
    }));
    toast.success(`Loaded details from ${ref}`);
  };

  // Reset Filters
  const handleResetFilters = () => {
    setFilterOwner('All Owners');
    setFilterDateRange('All Month & Year');
    setFilterCustomer('Select Customer');
    setFilterOppOrder('Select Opportunity/Order');
    setFilterBizOpp('Select');
    setFilterProductService('Select Product/Service');
    setFilterPaymentStatus('All');
    setFilterInvoiceType('Select Invoice Type');
    setFilterOrderType('All');
    setSearchQuery('');
    toast.info('Invoice filters reset to default');
  };

  const handleOpenAddInvoice = () => {
    setEditingInvoiceId(null);
    setAddInvoiceForm(buildEmptyInvoiceForm(getNextDocumentSequence(invoices, 'CTINV#', 15259, ['invoiceNo', 'invoiceNumber'])));
    setViewMode('create');
  };

  // Filtered Invoices
  const filteredList = useMemo(() => {
    return invoices.filter((item) => {
      if (filterOwner !== 'All Owners' && item.owner !== filterOwner) return false;
      if (filterCustomer !== 'Select Customer' && item.customer !== filterCustomer) return false;
      if (filterPaymentStatus !== 'All' && item.status !== filterPaymentStatus) return false;
      if (filterInvoiceType !== 'Select Invoice Type' && item.invoiceType !== filterInvoiceType) return false;
      if (filterBizOpp !== 'Select' && item.bizOpp !== filterBizOpp) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = (item.invoiceNo || '').toLowerCase().includes(q);
        const matchCust = (item.customer || '').toLowerCase().includes(q);
        const matchOpp = (item.opportunityOrder || '').toLowerCase().includes(q);
        const matchOwner = (item.owner || '').toLowerCase().includes(q);
        if (!matchNo && !matchCust && !matchOpp && !matchOwner) return false;
      }

      return true;
    });
  }, [
    invoices,
    filterOwner,
    filterCustomer,
    filterPaymentStatus,
    filterInvoiceType,
    filterBizOpp,
    searchQuery
  ]);

  // Pagination
  const totalPages = Math.ceil(filteredList.length / rowsPerPage) || 1;
  const pagedList = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredList.slice(start, start + rowsPerPage);
  }, [filteredList, currentPage, rowsPerPage]);

  // Create / Update Tax Invoice. Totals come from computeInvoiceTotals(), the same
  // function the form displays, and match computeDocumentFinancials() used by the PDF.
  const handleAddInvoiceSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingInvoice) return;
    const form = addInvoiceForm;
    if (!String(form.customer || '').trim()) {
      toast.error("Please enter the client's business name");
      return;
    }
    const lineItems = (form.products || []).map((p) => {
      const quantity = parseFloat(p.quantity) || 0;
      const price = parseFloat(p.price) || 0;
      return { ...p, quantity, price, total: Math.round(quantity * price * 100) / 100 };
    });
    if (lineItems.some((p) => !String(p.itemName || '').trim())) {
      toast.error('Every invoice item needs a product name');
      return;
    }
    if (lineItems.some((p) => p.quantity <= 0)) {
      toast.error('Every invoice item needs a quantity above 0');
      return;
    }
    const t = computeInvoiceTotals({ ...form, products: lineItems });
    if (t.subtotal <= 0) {
      toast.error('Add at least one product (or an amount) to the invoice');
      return;
    }

    let status = 'Pending';
    if (t.advancePaid >= t.total && t.total > 0) status = 'Paid';
    else if (t.advancePaid > 0) status = 'Partially Paid';

    const existingInv = editingInvoiceId ? invoices.find((inv) => String(inv.id) === String(editingInvoiceId)) : null;

    let invoiceNo = String(form.invoiceNumber || '').trim();
    if (!editingInvoiceId) {
      const exists = invoiceNo && invoices.some((inv) => String(inv.invoiceNo || '').trim().toLowerCase() === invoiceNo.toLowerCase());
      if (!invoiceNo || exists) invoiceNo = getNextDocumentSequence(invoices, 'CTINV#', 15259, ['invoiceNo', 'invoiceNumber']);
    } else if (!invoiceNo) {
      invoiceNo = existingInv?.invoiceNo || '';
    }

    const invoiceObj = {
      ...(existingInv || {}),
      id: editingInvoiceId || `inv-${Date.now()}`,
      invoiceNo,
      date: form.invoiceDate || todayPlusDays(0),
      owner: existingInv?.owner || defaultOwner,
      ownerAvatarBg: existingInv?.ownerAvatarBg || 'bg-[#011635] text-white',
      customer: form.customer.trim(),
      customerPhone: form.customerPhone || '',
      phone: form.customerPhone || '',
      customerTrn: form.customerTrn || '',
      customerAddress: form.customerAddress || '',
      customerLocation: form.customerLocation || '',
      customerEmail: form.customerEmail || '',
      customFields: (form.customFields || []).filter((f) => String(f.label || '').trim() || String(f.value || '').trim()),
      opportunityOrder: form.opportunityOrder || '',
      referenceNumber: form.referenceNumber || '',
      lpoDate: form.lpoDate || '',
      lpoNumber: form.lpoNumber || '',
      paymentLocation: form.paymentLocation || '',
      attention: form.attention || '',
      description: form.description || '',
      nextFollowup: form.invoiceDueDate || '',
      invoiceDueDate: form.invoiceDueDate || '',
      subtotal: t.subtotal,
      discount: t.discountAmt,
      discountType: form.discountType || 'AED',
      discountValue: form.discountValue || '',
      adjustment: t.adjustment,
      vat: t.vat,
      vatRate: form.vatType === 'Without VAT' ? '0' : String(form.vatRate ?? getDefaultVatRate()),
      vatType: form.vatType || 'With VAT',
      rawAmount: t.total,
      advancePaid: t.advancePaid,
      rawPaid: t.advancePaid,
      rawBalance: t.balance,
      amount: fmtAED(t.total),
      paid: fmtAED(t.advancePaid),
      balance: fmtAED(t.balance),
      status,
      invoiceType: form.invoiceType || 'Standard Tax Invoice',
      productService: existingInv?.productService || 'Commercial Supply',
      bizOpp: existingInv?.bizOpp || 'New Business',
      productImage1: form.productImage1 || null,
      productImage2: form.productImage2 || null,
      productImages: [form.productImage1, form.productImage2].filter(Boolean),
      products: lineItems
    };

    setIsSubmittingInvoice(true);
    try {
      await saveInvoiceToApi(invoiceObj);
      window.dispatchEvent(new Event('alzaydan_sales_sync'));
      if (editingInvoiceId) {
        setInvoices((prev) => prev.map((inv) => (String(inv.id) === String(editingInvoiceId) ? invoiceObj : inv)));
        toast.success(`Tax Invoice "${invoiceObj.invoiceNo}" updated`);
      } else {
        setInvoices((prev) => [invoiceObj, ...prev]);
        toast.success(`Tax Invoice "${invoiceObj.invoiceNo}" saved`);
      }
      setEditingInvoiceId(null);
      setViewMode('list');
    } catch (err) {
      toast.error(err?.message || 'Failed to save invoice to database');
    } finally {
      setIsSubmittingInvoice(false);
    }
  };

  const handleOpenEdit = (item) => {
    setActiveActionId(null);
    setSelectedInvoiceDetail(null);
    setEditingInvoiceId(item.id);

    const toNum = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0;
    const fin = computeDocumentFinancials(item);
    const products = Array.isArray(item.products) ? item.products : [];
    const cleanAdv = toNum(item.rawPaid ?? item.advancePaid ?? item.paid);
    const adj = toNum(item.adjustment);
    const discType = item.discountType || 'AED';
    const discVal = item.discountValue !== undefined && item.discountValue !== '' ? item.discountValue : fin.disc ? String(fin.disc) : '';

    setAddInvoiceForm({
      ...buildEmptyInvoiceForm(item.invoiceNo || 'CTINV#15259'),
      customer: item.customer || '',
      customerPhone: item.customerPhone || item.phone || '',
      customerTrn: item.customerTrn || '',
      customerAddress: item.customerAddress || '',
      customerLocation: item.customerLocation || '',
      customerEmail: item.customerEmail || '',
      customFields: Array.isArray(item.customFields) ? item.customFields : [],
      opportunityOrder: item.opportunityOrder || '',
      lpoDate: item.lpoDate || '',
      referenceNumber: item.referenceNumber || '',
      amount: products.length === 0 && fin.gross > 0 ? String(fin.gross.toFixed(2)) : '',
      vatRate: String(item.vatRate ?? getDefaultVatRate()),
      vatType: item.vatType || 'With VAT',
      paymentLocation: item.paymentLocation || '',
      invoiceDate: item.date || item.invoiceDate || todayPlusDays(0),
      invoiceDueDate: item.invoiceDueDate || item.nextFollowup || '',
      lpoNumber: item.lpoNumber || '',
      invoiceType: item.invoiceType || 'Standard Tax Invoice',
      discountType: discType,
      discountValue: discVal,
      adjustment: adj ? String(adj) : '',
      advancePaid: cleanAdv > 0 ? String(cleanAdv.toFixed(2)) : '',
      attention: item.attention || '',
      description: item.description || '',
      productImage1: item.productImage1 || item.productImages?.[0] || null,
      productImage2: item.productImage2 || item.productImages?.[1] || null,
      products: products.map((p, i) => ({ ...p, id: p.id || `line-${i}` }))
    });

    setViewMode('create');
  };

  const handleDelete = (id, no) => {
    const updated = invoices.filter((i) => i.id !== id && i.invoiceNo !== no);
    setInvoices(updated);
    deleteInvoiceFromApi(id || no)
      .then(() => window.dispatchEvent(new Event('alzaydan_sales_sync')))
      .catch(() => toast.error('Failed to delete invoice from database'));
    toast.success(`Invoice ${no || ''} deleted.`);
  };

  return (
    <div className="space-y-4">
      {/* ============================================================== */}
      {/* TIER 1: ADD / EDIT INVOICE VIEW                                */}
      {/* ============================================================== */}
      {viewMode === 'create' && (
        <TaxInvoiceForm
          form={addInvoiceForm}
          setForm={setAddInvoiceForm}
          isEditing={Boolean(editingInvoiceId)}
          isSubmitting={isSubmittingInvoice}
          onSubmit={handleAddInvoiceSubmit}
          onCancel={() => {
            setEditingInvoiceId(null);
            setViewMode('list');
          }}
          customerOptions={customerRecords}
          onCustomerSelect={handleCustomerSelectInInvoice}
          orderGroups={invoiceOrderGroups}
          onOrderSelect={handleOrderSelectInInvoice}
        />
      )}

      {/* ============================================================== */}
      {/* TIER: VIEW INVOICE (Full Page View matching User Reference)    */}
      {/* ============================================================== */}
      {viewMode === 'view' && selectedInvoiceDetail && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden animate-in fade-in duration-150 space-y-0">
          {/* Header Bar: Timestamp | Red [X] */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 tracking-wide">
              <FileText className="w-4 h-4 text-slate-500" />
              <span className="uppercase text-[11px] font-mono text-slate-600">
                INVOICE CREATED BY {selectedInvoiceDetail.owner || defaultOwner} ON {selectedInvoiceDetail.date || '16-11-2026'} | INVOICE LAST MODIFIED BY {selectedInvoiceDetail.owner || defaultOwner} ON {selectedInvoiceDetail.date || '16-11-2026'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCloseView}
              className="w-6 h-6 rounded bg-[#EF4444] hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition shadow-xs"
              title="Close and return to list"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            {/* Top 2-Column: Invoice Details & Overview Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* LEFT COLUMN: Invoice Details */}
              <div className="lg:col-span-6 bg-slate-50/50 rounded-2xl border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-center gap-2 font-bold text-slate-800 text-xs pb-2 border-b border-slate-200/60">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Invoice Details</span>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Invoice Owner</span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-[#011635] text-white text-[10px] font-bold flex items-center justify-center">
                        {(selectedInvoiceDetail.owner || defaultOwner)[0]?.toUpperCase()}
                      </div>
                      <span className="font-bold text-slate-800 uppercase">{selectedInvoiceDetail.owner || defaultOwner}</span>
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Invoice Number</span>
                    <span className="font-mono font-bold text-slate-900">{selectedInvoiceDetail.invoiceNo || 'CTINV#15260'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Invoice Type</span>
                    <span className="text-slate-800 font-medium">{selectedInvoiceDetail.invoiceType || 'Standard Tax Invoice'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Invoice Date</span>
                    <span className="font-mono text-slate-700">{selectedInvoiceDetail.date || '16-11-2026'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Opportunity</span>
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-blue-600">
                        {selectedInvoiceDetail.opportunityOrder || selectedInvoiceDetail.referenceNumber || 'Tap'}
                      </span>
                      <Info className="w-3 h-3 text-blue-500" />
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Customer Name</span>
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-blue-600">{selectedInvoiceDetail.customer || 'Shaheer'}</span>
                      <Info className="w-3 h-3 text-blue-500" />
                    </div>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Prepared By</span>
                    <span className="font-medium text-slate-800">{selectedInvoiceDetail.owner || defaultOwner}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Prepared By Mobile</span>
                    <span className="font-mono text-slate-700">+971585262058</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Prepared By Email</span>
                    <span className="text-slate-700">shemin@alzaydanfze.com</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Prepared By Designation</span>
                    <span className="text-slate-700">Sales Executive</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Attention</span>
                    <span className="font-semibold text-slate-800">{cleanField(selectedInvoiceDetail.attention) || '—'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Mobile</span>
                    <span className="font-mono text-slate-700">+971 567890987</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Status</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedInvoiceDetail.status === 'Paid'
                          ? 'bg-[#00A389] text-white'
                          : selectedInvoiceDetail.status === 'Partially Paid'
                          ? 'bg-blue-600 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {selectedInvoiceDetail.status || 'Pending'}
                    </span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Advance Paid</span>
                    <span className="font-mono font-bold text-emerald-600">{selectedInvoiceDetail.paid || 'AED 0.00'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Due Amount</span>
                    <span className="font-mono font-extrabold text-rose-600">{selectedInvoiceDetail.balance || selectedInvoiceDetail.amount}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Submitted For Approval</span>
                    <span className="text-slate-600 font-mono text-[11px]">
                      {(selectedInvoiceDetail.owner || defaultOwner).toUpperCase()} ON MON {selectedInvoiceDetail.date || '16-11-2026'} 5:45:13 PM
                    </span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Approved</span>
                    <span className="text-slate-600 font-mono text-[11px]">
                      {selectedInvoiceDetail.status === 'Paid'
                        ? `${(selectedInvoiceDetail.owner || defaultOwner).toUpperCase()} ON MON ${selectedInvoiceDetail.date || '16-11-2026'} 5:45:17 PM`
                        : 'Pending Approval'}
                    </span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Payment Location</span>
                    <span className="text-slate-800 font-medium">{selectedInvoiceDetail.paymentLocation || '—'}</span>
                  </div>

                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Tax Registration (TRN)</span>
                    <span className="font-mono font-bold text-slate-900">{getCompanyProfile().trnFormatted}</span>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Overview Metric Cards & Itemized Products */}
              <div className="lg:col-span-6 space-y-4">
                <div className="font-bold text-slate-800 text-xs pb-1 flex items-center justify-between">
                  <span>Overview</span>
                  <span className="text-[11px] font-mono text-slate-500 font-semibold">5% UAE VAT</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {/* ACTUAL PRICE */}
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">ACTUAL PRICE</div>
                      <div className="text-sm font-extrabold text-slate-900 mt-1 font-mono">
                        AED {invoiceProductsCalculated.sub.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                      AED
                    </div>
                  </div>

                  {/* VAT (5%) */}
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-slate-400">VAT (5%)</div>
                      <div className="text-sm font-extrabold text-slate-900 mt-1 font-mono">
                        AED {invoiceProductsCalculated.vat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                      %
                    </div>
                  </div>

                  {/* TOTAL INVOICE VALUE */}
                  <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80 shadow-2xs flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-blue-700">TOTAL INVOICE VALUE</div>
                      <div className="text-sm font-extrabold text-blue-700 mt-1 font-mono">
                        AED {invoiceProductsCalculated.tot.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-[#011635] text-white flex items-center justify-center font-bold text-xs">
                      $
                    </div>
                  </div>
                </div>

                {/* Products / Items Details (Right Column) */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#16477A]" />
                      <span className="text-xs font-bold text-slate-800">Products / Items Details</span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500">
                      {currentInvoiceProducts.length} {currentInvoiceProducts.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full min-w-[700px] text-left text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 font-bold text-[11px] border-b border-slate-200">
                          <th className="py-2.5 px-3">Item Name</th>
                          <th className="py-2.5 px-2.5">Code</th>
                          <th className="py-2.5 px-2.5">Brand</th>
                          <th className="py-2.5 px-2 text-center">QTY</th>
                          <th className="py-2.5 px-2.5 text-right">Unit Price</th>
                          <th className="py-2.5 px-3 text-right">Total (AED)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {currentInvoiceProducts.map((p, idx) => {
                          const itemTotal = parseFloat(p.total ?? (p.quantity * p.price || 0)) || 0;
                          return (
                            <tr key={p.id || idx} className="hover:bg-slate-50/50">
                              <td className="py-2.5 px-3">
                                <span className="font-semibold text-slate-900 block">{p.itemName || '—'}</span>
                                {(p.description || p.itemCode) && (
                                  <span className="text-[10px] text-slate-500 block">
                                    {p.description || `Technical spec code: ${p.itemCode}`}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 font-mono text-slate-600 text-[11px]">{p.itemCode || '—'}</td>
                              <td className="py-2.5 px-2.5 text-slate-700">{p.brand || '—'}</td>
                              <td className="py-2.5 px-2 text-center font-bold text-slate-800">{p.quantity || 1}</td>
                              <td className="py-2.5 px-2.5 text-right font-mono text-slate-700">
                                {(parseFloat(p.price) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-[#16477A]">
                                {itemTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50/80 font-bold border-t border-slate-200 text-xs">
                          <td colSpan={5} className="py-2 px-3 text-right text-slate-600">
                            Subtotal:
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-900">
                            AED {invoiceProductsCalculated.sub.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/80 font-bold text-xs">
                          <td colSpan={5} className="py-1.5 px-3 text-right text-slate-500 font-medium">
                            5% UAE VAT:
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono text-slate-700">
                            AED {invoiceProductsCalculated.vat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr className="bg-blue-50/60 font-extrabold text-xs text-[#011635] border-t border-blue-100">
                          <td colSpan={5} className="py-2 px-3 text-right text-[#011635]">
                            Total Invoice Value:
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-[#16477A] text-sm">
                            AED {invoiceProductsCalculated.tot.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Attached Product Images (if any) */}
            {(selectedInvoiceDetail.productImage1 || selectedInvoiceDetail.productImage2 || (selectedInvoiceDetail.productImages && selectedInvoiceDetail.productImages.length > 0)) && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800">Attached Product Photos</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {[selectedInvoiceDetail.productImage1, selectedInvoiceDetail.productImage2].filter(Boolean).length} {([selectedInvoiceDetail.productImage1, selectedInvoiceDetail.productImage2].filter(Boolean).length === 1) ? 'photo' : 'photos'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedInvoiceDetail.productImage1 && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-3 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                        Product Image 1 (Primary Photo)
                      </span>
                      <div className="rounded-lg overflow-hidden h-48 bg-white border border-slate-200/80 flex items-center justify-center p-2">
                        <img
                          src={selectedInvoiceDetail.productImage1}
                          alt="Product 1"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                  )}

                  {selectedInvoiceDetail.productImage2 && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-3 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                        Product Image 2 (Secondary / Spec Photo)
                      </span>
                      <div className="rounded-lg overflow-hidden h-48 bg-white border border-slate-200/80 flex items-center justify-center p-2">
                        <img
                          src={selectedInvoiceDetail.productImage2}
                          alt="Product 2"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Scope / Details & Comments & Settlement */}
            <div className="bg-slate-50/60 rounded-2xl border border-slate-200/80 p-5 space-y-4">
              {selectedInvoiceDetail.description && (
                <div>
                  <div className="font-bold text-slate-800 text-xs mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Invoice Scope &amp; Details</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200/70 font-medium">
                    {selectedInvoiceDetail.description}
                  </p>
                </div>
              )}

              {/* Settlement & Amount in Words */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 space-y-2">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-blue-600" />
                    <span>Bank Wire Transfer Information</span>
                  </div>
                  <div className="space-y-1 text-slate-600 text-[11.5px]">
                    <div><span className="text-slate-500">Bank:</span> Emirates NBD Bank PJSC</div>
                    <div><span className="text-slate-500">Beneficiary:</span> AL ZAYDAN INTERNATIONAL FZE</div>
                    <div><span className="text-slate-500">Account No:</span> <span className="font-mono font-bold text-slate-900">1012345678901</span></div>
                    <div><span className="text-slate-500">IBAN:</span> <span className="font-mono font-bold text-slate-900">AE24 0260 0010 1234 5678 901</span></div>
                    <div><span className="text-slate-500">SWIFT / BIC:</span> <span className="font-mono font-bold text-slate-900">EBILAEAD</span></div>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-slate-200/70 space-y-2 flex flex-col justify-between">
                  <div>
                    <span className="text-slate-500 font-bold uppercase tracking-wider text-[10px] block">Settlement Status</span>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-slate-600">Amount Paid:</span>
                      <span className="font-mono text-emerald-600 font-bold">{selectedInvoiceDetail.paid || 'AED 0.00'}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1 pt-1 border-t border-slate-100">
                      <span className="font-bold text-slate-900">Outstanding Balance:</span>
                      <span className="font-mono font-extrabold text-rose-600 text-sm">
                        {selectedInvoiceDetail.balance || `AED ${invoiceProductsCalculated.tot.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-slate-500 text-[11px] block font-medium">Amount in Words:</span>
                    <span className="font-bold text-[#16477A] text-[11.5px] block mt-0.5">
                      {numberToAEDWords(invoiceProductsCalculated.tot)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Buttons: Back on left, Print/Edit/Delete on right */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleCloseView}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPdfPreview(selectedInvoiceDetail)}
                  className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                {onCreateDeliveryNote && (
                  <button
                    type="button"
                    onClick={() => handleCreateDeliveryNote(selectedInvoiceDetail)}
                    className="px-3.5 py-2 rounded-xl bg-[#011635] hover:bg-[#0a274e] text-white font-bold text-xs flex items-center gap-1 transition cursor-pointer shadow-xs"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Create Delivery Note</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const itemToEdit = selectedInvoiceDetail;
                    handleCloseView();
                    handleOpenEdit(itemToEdit);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleDelete(selectedInvoiceDetail.id, selectedInvoiceDetail.invoiceNo);
                    handleCloseView();
                  }}
                  className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-red-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TIER 2: TAX INVOICE LIST VIEW (Matching Reference Image 2)     */}
      {/* ============================================================== */}
      {viewMode === 'list' && (
        <>
          {/* ============================================================== */}
          {/* 1. TOP SUB-RIBBON TABS: [📄 Invoice]  [📋 Payment Followup]    */}
          {/* ============================================================== */}
          <div className="bg-white rounded-2xl p-2 border border-slate-200/80 shadow-2xs flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('Invoice')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === 'Invoice'
                  ? 'bg-white border border-slate-300 text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Invoice</span>
            </button>

            <button
              type="button"
              onClick={() => setSubTab('Payment Followup')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                subTab === 'Payment Followup'
                  ? 'bg-white border border-slate-300 text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 text-slate-500" />
              <span>Payment Followup</span>
            </button>
          </div>

          {/* ============================================================== */}
          {/* MOBILE-ONLY VIEW (< 768px) — White & Dark Blue (#011635)       */}
          {/* ============================================================== */}
          <div className="md:hidden space-y-3">
            <MobileFilterCard
              onResetFilters={handleResetFilters}
              activeExtraCount={
                (filterDateRange !== 'All Month & Year' ? 1 : 0) +
                (filterOppOrder !== 'Select Opportunity/Order' ? 1 : 0) +
                (filterBizOpp !== 'Select' ? 1 : 0) +
                (filterProductService !== 'Select Product/Service' ? 1 : 0) +
                (filterInvoiceType !== 'Select Invoice Type' ? 1 : 0) +
                (filterOrderType !== 'All' ? 1 : 0)
              }
              primaryFilters={
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Select Owner
                    </label>
                    <select
                      value={filterOwner}
                      onChange={(e) => { setFilterOwner(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="All Owners">All Owners</option>
                      {ownerOptions.map((owner) => (
                        <option key={`mob-inv-own-${owner}`} value={owner}>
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
                      onChange={(e) => { setFilterCustomer(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="Select Customer">Select Customer</option>
                      {availableCustomers.map((c) => (
                        <option key={`mob-inv-cust-${c.name}`} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Payment Status
                    </label>
                    <select
                      value={filterPaymentStatus}
                      onChange={(e) => { setFilterPaymentStatus(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="All">All</option>
                      <option value="Paid">Paid</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Pending">Pending</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                </>
              }
              extraFilters={
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Invoice Date
                    </label>
                    <input
                      type="text"
                      value={filterDateRange}
                      onChange={(e) => setFilterDateRange(e.target.value)}
                      placeholder="All Month & Year"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Opportunity / Order
                    </label>
                    <select
                      value={filterOppOrder}
                      onChange={(e) => { setFilterOppOrder(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="Select Opportunity/Order">Select Opportunity/Order</option>
                      {oppOrderOptions.map((opt) => (
                        <option key={`mob-inv-oo-${opt}`} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Invoice Type
                    </label>
                    <select
                      value={filterInvoiceType}
                      onChange={(e) => { setFilterInvoiceType(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="Select Invoice Type">Select Invoice Type</option>
                      <option value="Standard Tax Invoice">Standard Tax Invoice</option>
                      <option value="Advance Invoice">Advance Invoice</option>
                      <option value="Retention Invoice">Retention Invoice</option>
                      <option value="File Upload">File Upload</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#011635] mb-1">
                      Order Type
                    </label>
                    <select
                      value={filterOrderType}
                      onChange={(e) => { setFilterOrderType(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-[#011635]"
                    >
                      <option value="All">All</option>
                      <option value="Supply">Supply</option>
                      <option value="Fit Out">Fit Out</option>
                      <option value="Installation">Installation</option>
                      <option value="Projects">Projects</option>
                    </select>
                  </div>
                </>
              }
            />

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs space-y-3">
              <MobileListHeader
                icon={FileText}
                title={subTab === 'Payment Followup' ? 'Payment Followup' : 'Tax Invoice'}
                countLabel={`${filteredList.length} ${filteredList.length === 1 ? 'Inv' : 'Invs'}`}
                primaryAction={{
                  label: '+ INVOICE',
                  icon: <Plus className="w-3.5 h-3.5" />,
                  onClick: handleOpenAddInvoice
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
                searchPlaceholder="Search Invoice..."
              />

              <MobileCompactTable
                rows={pagedList}
                startIndex={(currentPage - 1) * rowsPerPage}
                detailsLabel="Invoice / Customer"
                valueLabel="Amount (AED)"
                statusLabel="Status"
                emptyText="No invoices found matching the selected filters."
                onRowTitleClick={(item) => handleOpenView(item)}
                renderPrimaryTitle={(item) => item.invoiceNo || 'Tax Invoice'}
                renderSubtitle={(item) =>
                  `${item.customer || 'Customer'}${item.opportunityOrder ? ` (${item.opportunityOrder})` : ''}`
                }
                renderMeta={(item) =>
                  `${item.owner || 'Al Zaydan'} • ${item.date || ''}${item.balance ? ` • Bal: ${item.balance}` : ''}`
                }
                renderValue={(item) => item.amount || 'AED 0.00'}
                renderStatus={(item) => (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold truncate max-w-full ${
                      item.status === 'Paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : item.status === 'Pending'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-[#011635]/8 text-[#011635]'
                    }`}
                  >
                    {item.status || 'Pending'}
                  </span>
                )}
                getActions={(item) => [
                  {
                    label: 'View Invoice',
                    icon: <BookOpen className="w-4 h-4" />,
                    onClick: () => handleOpenView(item)
                  },
                  {
                    label: 'Edit Invoice',
                    icon: <Edit3 className="w-4 h-4" />,
                    onClick: () => handleOpenEdit(item)
                  },
                  {
                    label: 'Print / PDF',
                    icon: <Printer className="w-4 h-4" />,
                    onClick: () => handleOpenPdfPreview(item)
                  },
                  ...(onCreateDeliveryNote
                    ? [{
                        label: 'Create Delivery Note',
                        icon: <Truck className="w-4 h-4" />,
                        onClick: () => handleCreateDeliveryNote(item)
                      }]
                    : []),
                  {
                    label: 'Delete',
                    icon: <Trash2 className="w-4 h-4" />,
                    danger: true,
                    onClick: () => handleDelete(item.id, item.invoiceNo)
                  }
                ]}
              />

              <MobilePaginationBar
                totalItems={filteredList.length}
                currentPage={currentPage}
                rowsPerPage={rowsPerPage}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>

          {/* ============================================================== */}
          {/* 2. TOP FILTER CARD (Desktop >= 768px — 100% Untouched)        */}
          {/* ============================================================== */}
          <div className="hidden md:block bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            {/* Row 1: Select Owner | Invoice Date | Customer | Opportunity/Order */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Select Owner
                </label>
                <select
                  value={filterOwner}
                  onChange={(e) => { setFilterOwner(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="All Owners">All Owners</option>
                  {ownerOptions.map((owner) => (
                    <option key={owner} value={owner}>
                      {owner}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Invoice Date
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={filterDateRange}
                    onChange={(e) => setFilterDateRange(e.target.value)}
                    placeholder="All Month & Year"
                    className="w-full pl-3 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setFilterDateRange('All Month & Year')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title="Reset date"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Customer
                </label>
                <select
                  value={filterCustomer}
                  onChange={(e) => { setFilterCustomer(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="Select Customer">Select Customer</option>
                  {availableCustomers.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Opportunity/Order
                </label>
                <select
                  value={filterOppOrder}
                  onChange={(e) => { setFilterOppOrder(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="Select Opportunity/Order">Select Opportunity/Order</option>
                  {oppOrderOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Business Opportunity | Product/Service | Payment Status | Invoice Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Business Opportunity
                </label>
                <select
                  value={filterBizOpp}
                  onChange={(e) => { setFilterBizOpp(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="Select">Select</option>
                  <option value="New Business">New Business</option>
                  <option value="Expansion">Expansion</option>
                  <option value="Renewal">Renewal</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Product/Service
                </label>
                <select
                  value={filterProductService}
                  onChange={(e) => { setFilterProductService(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="Select Product/Service">Select Product/Service</option>
                  <option value="Fleet Maintenance">Fleet Maintenance</option>
                  <option value="Chiller Installation">Chiller Installation</option>
                  <option value="HVAC Cold Storage">HVAC Cold Storage</option>
                  <option value="Chemical Feedstock">Chemical Feedstock</option>
                  <option value="Commercial Technical Services">Commercial Technical Services</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Payment Status
                </label>
                <select
                  value={filterPaymentStatus}
                  onChange={(e) => { setFilterPaymentStatus(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="All">All</option>
                  <option value="Paid">Paid</option>
                  <option value="Partially Paid">Partially Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Invoice Type
                </label>
                <select
                  value={filterInvoiceType}
                  onChange={(e) => { setFilterInvoiceType(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="Select Invoice Type">Select Invoice Type</option>
                  <option value="Standard Tax Invoice">Standard Tax Invoice</option>
                  <option value="Advance Invoice">Advance Invoice</option>
                  <option value="Retention Invoice">Retention Invoice</option>
                  <option value="File Upload">File Upload</option>
                </select>
              </div>
            </div>

            {/* Row 3: Order Type + Reset Action */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="w-full sm:w-64">
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Order Type
                </label>
                <select
                  value={filterOrderType}
                  onChange={(e) => { setFilterOrderType(e.target.value); setCurrentPage(1); }}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none cursor-pointer text-slate-800"
                >
                  <option value="All">All</option>
                  <option value="Supply">Supply</option>
                  <option value="Fit Out">Fit Out</option>
                  <option value="Installation">Installation</option>
                  <option value="Projects">Projects</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-rose-500 hover:text-rose-700 hover:underline cursor-pointer self-end sm:self-center"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {/* ============================================================== */}
          {/* 3. TABLE CONTAINER (Desktop >= 768px — 100% Untouched)        */}
          {/* ============================================================== */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            {/* Action Header: 📄 Invoice + [+ INVOICE] */}
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/40">
              <div className="flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-blue-600" />
                <h2 className="font-extrabold text-sm text-slate-900 tracking-tight">
                  Invoice
                </h2>
              </div>

              <button
                type="button"
                onClick={handleOpenAddInvoice}
                className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>+ INVOICE</span>
              </button>
            </div>

            {/* Sub-bar: Shows [10 ▾] Rows & Search Invoice */}
            <div className="p-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                <span>Shows</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 font-bold outline-none cursor-pointer"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <span>Rows</span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search Invoice"
                  className="pl-3 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#011635] outline-none text-slate-800 w-48 sm:w-64"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Table (Columns: Sl No., Date ▾, Owner, Invoice No., Opportunity/Order, Customer, Next Followup, Amount, Paid, Balance, Status, Action) */}
            <div className="overflow-x-auto min-h-[360px] pb-16">
              <table className="w-full min-w-[1100px] text-left text-xs">
                <thead>
                  <tr className="text-slate-500 text-[11px] font-bold border-b border-slate-100 bg-slate-50/50">
                    <th className="py-3 px-3">Sl No.</th>
                    <th className="py-3 px-3">Date ▾</th>
                    <th className="py-3 px-3">Owner</th>
                    <th className="py-3 px-3">Invoice No.</th>
                    <th className="py-3 px-3">Opportunity/Order</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Next Followup</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Paid</th>
                    <th className="py-3 px-3">Balance</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-20 text-center text-slate-400 font-medium text-xs">
                        <div className="flex flex-col items-center justify-center gap-1.5">
                          <FileText className="w-9 h-9 text-slate-300 stroke-[1.5]" />
                          <span className="font-bold text-slate-600">No invoices found.</span>
                          <span className="text-[11px] text-slate-400">Click '+ INVOICE' above to generate a new tax invoice.</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    pagedList.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-3 font-mono text-slate-400 font-bold text-[11px]">
                          {String((currentPage - 1) * rowsPerPage + idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 text-[11px]">
                          {item.date}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${item.ownerAvatarBg || 'bg-[#011635] text-white'}`}
                            >
                              {(item.owner || 'A').charAt(0)}
                            </div>
                            <span className="font-semibold text-slate-800">{item.owner || 'Al Zaydan'}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-xs">
                          <button
                            type="button"
                            onClick={() => handleOpenView(item)}
                            className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                            title="View Invoice Details"
                          >
                            {item.invoiceNo}
                          </button>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 text-[11px] max-w-[130px] truncate" title={item.opportunityOrder}>
                          {item.opportunityOrder}
                        </td>
                        <td className="py-3 px-3 font-semibold text-slate-800 max-w-[150px] truncate" title={item.customer}>
                          {item.customer}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-500 text-[11px]">
                          {item.nextFollowup}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-slate-800">
                          {item.amount}
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-600 font-medium">
                          {item.paid}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-rose-600">
                          {item.balance}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.status === 'Paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : item.status === 'Partially Paid'
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : item.status === 'Pending'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="relative inline-block text-left" data-dropdown-container>
                            <button
                              type="button"
                              onClick={() =>
                                setActiveActionId(activeActionId === item.id ? null : item.id)
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#00607A] hover:bg-[#004e63] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                              title="Actions"
                            >
                              <Settings className="w-3.5 h-3.5" />
                              <ChevronDown className="w-3 h-3" />
                            </button>

                            {activeActionId === item.id && (
                              <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl shadow-xl border border-slate-200/90 z-30 py-2 px-1 text-left animate-in fade-in duration-100">
                                <button
                                  type="button"
                                  onClick={() => handleOpenView(item)}
                                  className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer"
                                >
                                  <BookOpen className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                                  <span>View</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(item)}
                                  className="w-full px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-3 font-medium transition cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4 text-slate-600 stroke-[1.8]" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    handleOpenPdfPreview(item);
                                    setActiveActionId(null);
                                  }}
                                  className="w-full px-3 py-2 text-[13px] text-[#011635] hover:bg-slate-50 rounded-lg flex items-center gap-3 font-semibold transition cursor-pointer"
                                >
                                  <Printer className="w-4 h-4 text-[#16477A] stroke-[1.8]" />
                                  <span>Print / PDF</span>
                                </button>

                                {onCreateDeliveryNote && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveActionId(null);
                                      handleCreateDeliveryNote(item);
                                    }}
                                    className="w-full px-3 py-2 text-[13px] text-[#011635] hover:bg-slate-50 rounded-lg flex items-center gap-3 font-semibold transition cursor-pointer"
                                  >
                                    <Truck className="w-4 h-4 text-[#16477A] stroke-[1.8]" />
                                    <span>Create Delivery Note</span>
                                  </button>
                                )}

                                <div className="my-1 border-t border-slate-100" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    handleDelete(item.id, item.invoiceNo);
                                    setActiveActionId(null);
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

            {/* Pagination Controls */}
            <div className="p-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing {filteredList.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1} to{' '}
                {Math.min(currentPage * rowsPerPage, filteredList.length)} of {filteredList.length} entries
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer text-xs"
                >
                  &laquo;
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                  <button
                    key={pg}
                    type="button"
                    onClick={() => setCurrentPage(pg)}
                    className={`w-7 h-7 rounded-lg font-bold text-xs transition cursor-pointer ${
                      currentPage === pg
                        ? 'bg-[#00875A] text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pg}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer text-xs"
                >
                  &raquo;
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ============================================================== */}
      {/* COMMERCIAL TAX INVOICE A4 PDF DOCUMENT PREVIEW MODAL           */}
      {/* ============================================================== */}
      <CommercialDocumentPdfModal
        isOpen={pdfPreviewModal.isOpen}
        onClose={handleClosePdfPreview}
        docType="TAX INVOICE"
        data={pdfPreviewModal.data}
      />
    </div>
  );
}
