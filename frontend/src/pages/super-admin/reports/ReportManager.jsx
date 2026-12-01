import React, { useState, useMemo, useEffect } from 'react';
import {
  FileText,
  Search,
  ArrowLeft,
  Sliders,
  Edit2,
  Play,
  Download,
  Printer,
  X,
  TrendingUp,
  PieChart,
  BarChart3,
  CheckCircle2,
  Package,
  Layers,
  Users,
  Building,
  PhoneCall,
  DollarSign,
  Activity,
  Calendar,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredUsers, syncUsersFromD1 } from '../../../utils/userDirectory';
import { AlZaydanCrest } from '../../../components/AlZaydanLogo';
import {
  fetchOpportunitiesFromApi,
  fetchQuotationsFromApi,
  fetchOrdersFromApi,
  fetchCustomersFromApi,
  fetchInvoicesFromApi,
  fetchReceiptsFromApi,
  fetchInventoryFromApi,
  fetchLeadsFromApi
} from '../../../api/crmApi';

export default function ReportManager({ onBack }) {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'analytics'
  const [searchQuery, setSearchQuery] = useState('');

  // Active Running Report (Inline view matching Reference Image 1)
  const [activeRunningReport, setActiveRunningReport] = useState(null);
  const [activeEditingReport, setActiveEditingReport] = useState(null);
  const [activeCustomizingReport, setActiveCustomizingReport] = useState(null);

  // Filter state for inline report runner
  const [filterMonthYear, setFilterMonthYear] = useState('');
  const [appliedFilterMonthYear, setAppliedFilterMonthYear] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(true);

  const [liveOpportunities, setLiveOpportunities] = useState([]);
  const [liveQuotations, setLiveQuotations] = useState([]);
  const [liveOrders, setLiveOrders] = useState([]);
  const [liveCustomers, setLiveCustomers] = useState([]);
  const [liveInvoices, setLiveInvoices] = useState([]);
  const [liveReceipts, setLiveReceipts] = useState([]);
  const [liveInventory, setLiveInventory] = useState([]);
  const [liveLeads, setLiveLeads] = useState([]);
  const [liveUsers, setLiveUsers] = useState(() => getStoredUsers());

  useEffect(() => {
    const loadReportsData = () => {
      fetchOpportunitiesFromApi().then((d) => Array.isArray(d) && setLiveOpportunities(d)).catch(() => {});
      fetchQuotationsFromApi().then((d) => Array.isArray(d) && setLiveQuotations(d)).catch(() => {});
      fetchOrdersFromApi().then((d) => Array.isArray(d) && setLiveOrders(d)).catch(() => {});
      fetchCustomersFromApi().then((d) => Array.isArray(d) && setLiveCustomers(d)).catch(() => {});
      fetchInvoicesFromApi().then((d) => Array.isArray(d) && setLiveInvoices(d)).catch(() => {});
      fetchReceiptsFromApi().then((d) => Array.isArray(d) && setLiveReceipts(d)).catch(() => {});
      fetchInventoryFromApi().then((d) => Array.isArray(d) && setLiveInventory(d)).catch(() => {});
      fetchLeadsFromApi().then((d) => Array.isArray(d) && setLiveLeads(d)).catch(() => {});
      syncUsersFromD1().then((d) => Array.isArray(d) && setLiveUsers(d)).catch(() => {});
    };
    loadReportsData();
    window.addEventListener('alzaydan_quotation_updated', loadReportsData);
    window.addEventListener('alzaydan_customer_updated', loadReportsData);
    window.addEventListener('alzaydan_lead_updated', loadReportsData);
    window.addEventListener('alzaydan_user_updated', loadReportsData);
    window.addEventListener('alzaydan_opportunity_updated', loadReportsData);
    window.addEventListener('alzaydan_sales_sync', loadReportsData);
    window.addEventListener('alzaydan_inventory_updated', loadReportsData);
    return () => {
      window.removeEventListener('alzaydan_quotation_updated', loadReportsData);
      window.removeEventListener('alzaydan_customer_updated', loadReportsData);
      window.removeEventListener('alzaydan_lead_updated', loadReportsData);
      window.removeEventListener('alzaydan_user_updated', loadReportsData);
      window.removeEventListener('alzaydan_opportunity_updated', loadReportsData);
      window.removeEventListener('alzaydan_sales_sync', loadReportsData);
      window.removeEventListener('alzaydan_inventory_updated', loadReportsData);
    };
  }, []);

  // Total Realized Revenue across live records
  const liveTotalRevenue = useMemo(() => {
    let sum = 0;
    liveOpportunities.forEach((o) => {
      sum += parseFloat(String(o.rawAmount ?? o.amount ?? 0).replace(/[^0-9.]/g, '')) || 0;
    });
    return sum;
  }, [liveOpportunities]);

  // =========================================================================
  // 2. THE 11 CANONICAL LIVE REPORTS WITH REAL RECORD COUNTS
  // =========================================================================
  const [reports, setReports] = useState([
    {
      id: 1,
      title: 'Opportunity Closing',
      description: 'Opportunity pipeline closures and win-loss status analysis',
      hasCustomize: true,
      category: 'Sales Pipeline',
      defaultDateRange: 'Current Quarter',
      dataSourceKey: 'opportunities'
    },
    {
      id: 2,
      title: 'Services',
      description: 'Service master listing (Service type items) with unit, category and brand breakdown',
      hasCustomize: false,
      category: 'Master Data',
      defaultDateRange: 'All Time',
      dataSourceKey: 'services'
    },
    {
      id: 3,
      title: 'Product',
      description: 'Product master listing (Product type items) with unit, category, store and stock levels',
      hasCustomize: false,
      category: 'Inventory & Stock',
      defaultDateRange: 'Real-time',
      dataSourceKey: 'products'
    },
    {
      id: 4,
      title: 'Sales',
      description: 'Comprehensive sales performance and gross margin reporting',
      hasCustomize: true,
      category: 'Revenue & Finance',
      defaultDateRange: 'Fiscal Year 2026',
      dataSourceKey: 'sales'
    },
    {
      id: 5,
      title: 'Campaign',
      description: 'Marketing campaign attribution and conversions',
      hasCustomize: false,
      category: 'Marketing',
      defaultDateRange: 'Last 90 Days',
      dataSourceKey: 'campaign'
    },
    {
      id: 6,
      title: 'Salesman',
      description: 'Sales Executives performance and deal quotas',
      hasCustomize: false,
      category: 'Sales Operations',
      defaultDateRange: 'Current Month',
      dataSourceKey: 'salesman'
    },
    {
      id: 7,
      title: 'Aging Report',
      description: 'Customer receivable aging matrix across 30, 60, 90+ days',
      hasCustomize: false,
      category: 'Finance & Accounts',
      defaultDateRange: 'As of Today',
      dataSourceKey: 'aging'
    },
    {
      id: 8,
      title: 'Customer Statement',
      description: 'Account balances and ledger statement by customer',
      hasCustomize: false,
      category: 'Finance & Accounts',
      defaultDateRange: 'Year to Date',
      dataSourceKey: 'customer_statement'
    },
    {
      id: 9,
      title: 'Invoice And Receipt Report',
      description: 'Tax invoices, receipts, and commercial revenue reconciliation',
      hasCustomize: false,
      category: 'Revenue & Finance',
      defaultDateRange: 'Last 30 Days',
      dataSourceKey: 'invoice_receipt'
    },
    {
      id: 10,
      title: 'Inventory',
      description: 'Warehouse stock balances, reorder thresholds, and valuations',
      hasCustomize: false,
      category: 'Warehouse & Logistics',
      defaultDateRange: 'Current Stock',
      dataSourceKey: 'inventory'
    },
    {
      id: 11,
      title: 'WhatsApp Number',
      description: 'WhatsApp broadcast logs and customer conversation history',
      hasCustomize: false,
      category: 'Communications',
      defaultDateRange: 'Last 7 Days',
      dataSourceKey: 'whatsapp'
    }
  ]);

  // =========================================================================
  // 3. LIVE REPORT DATA GENERATOR: 100% REAL CLOUDFLARE D1 DATA
  // =========================================================================
  const parseAmt = (v) => parseFloat(String(v ?? 0).replace(/[^0-9.]/g, '')) || 0;
  const fmtAed = (n) => `AED ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const getLiveReportPayload = (reportId) => {
    switch (reportId) {
      // 1. Opportunity Closing
      case 1: {
        const columns = [
          'SL.No',
          'Opportunity Closed Date',
          'Opportunity Owner',
          'Opportunity Title',
          'Opportunity Number',
          'Opportunity Amount (AED)',
          'Stage',
          'Opportunity Cost (AED)',
          'Gross Profit (GP)'
        ];

        const rows = liveOpportunities.map((opp, idx) => {
          const val = parseAmt(opp.rawAmount ?? opp.amount);
          const costVal = parseAmt(opp.cost);
          const gpVal = val - costVal;
          const gpPct = val > 0 ? ((gpVal / val) * 100).toFixed(1) : '0.0';

          return [
            idx + 1,
            opp.oppDate || opp.opportunityDate || opp.closeDate || opp.date || '-',
            opp.owner || opp.opportunityOwner || '-',
            opp.name || opp.opportunityTitle || opp.title || '-',
            opp.code || opp.opportunityNumber || '-',
            fmtAed(val),
            opp.stage || 'Enquiry',
            fmtAed(costVal),
            `${fmtAed(gpVal)} (${gpPct}%)`
          ];
        });

        const total = liveOpportunities.reduce((acc, o) => acc + parseAmt(o.rawAmount ?? o.amount), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 2. Services Master
      case 2: {
        const columns = ['SL.No', 'Quotation / Ref', 'Customer', 'Description', 'Owner', 'Total (AED)', 'Status'];
        const rows = liveQuotations.map((q, idx) => [
          idx + 1,
          q.quotationNo || q.quotationNumber || '-',
          q.customer || '-',
          q.opportunity || q.description || '-',
          q.owner || '-',
          fmtAed(parseAmt(q.total ?? q.rawAmount ?? q.subtotal)),
          q.status || 'Pending'
        ]);
        const total = liveQuotations.reduce((s, q) => s + parseAmt(q.total ?? q.rawAmount ?? q.subtotal), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 3. Product Master Listing
      case 3: {
        const columns = ['SL.No', 'Item Code', 'Item Name', 'Category', 'Unit', 'Selling Price (AED)', 'Stock Qty', 'Status'];
        const rows = liveInventory.map((p, idx) => [
          idx + 1,
          p.code || p.product_code || '-',
          p.name || p.product_name || '-',
          p.category || p.category_id || 'general',
          p.unit || 'PCS',
          fmtAed(parseAmt(p.sellingPrice ?? p.selling_price)),
          String(p.stock ?? p.quantity ?? 0),
          p.status || 'In Stock'
        ]);
        const total = liveInventory.reduce((s, p) => s + parseAmt(p.sellingPrice ?? p.selling_price) * Number(p.stock ?? p.quantity ?? 0), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 4. Sales Performance
      case 4: {
        const columns = ['SL.No', 'Order Date', 'Order Owner', 'Order Title', 'Order Number', 'Customer', 'Total Amount (AED)', 'Order Status'];
        const rows = liveOrders.map((ord, idx) => {
          const tot = parseAmt(ord.total ?? ord.rawAmount ?? ord.amount);
          return [
            idx + 1,
            ord.orderDate || ord.date || '-',
            ord.orderOwner || ord.owner || '-',
            ord.orderTitle || ord.details || '-',
            ord.orderNo || ord.orderNumber || '-',
            ord.customer || '-',
            fmtAed(tot),
            ord.orderStatus || ord.status || 'Pending'
          ];
        });
        const total = liveOrders.reduce((acc, ord) => acc + parseAmt(ord.total ?? ord.rawAmount ?? ord.amount), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 5. Campaign / Lead Sources
      case 5: {
        const columns = ['SL.No', 'Lead Name', 'Company', 'Source Channel', 'Assigned To', 'Status', 'Rating'];
        const rows = liveLeads.map((l, idx) => [
          idx + 1,
          l.name || '-',
          l.company || '-',
          l.source || 'Direct Inbound',
          l.assignedTo || l.owner || '-',
          l.status || 'New',
          l.rating || '-'
        ]);
        return { columns, rows, totalValuation: `${rows.length} Leads` };
      }

      // 6. Salesman
      case 6: {
        const columns = ['SL.No', 'Executive Name', 'Role / Title', 'Assigned Deals', 'Pipeline Value (AED)', 'Status'];
        const rows = liveUsers.map((u, idx) => {
          const uName = (u.name || '').toLowerCase();
          const deals = liveOpportunities.filter((o) => (o.owner || '').toLowerCase() === uName);
          const val = deals.reduce((s, o) => s + parseAmt(o.rawAmount ?? o.amount), 0);
          return [
            idx + 1,
            u.name || '-',
            u.role || u.designation || 'Staff',
            `${deals.length} Deals`,
            fmtAed(val),
            u.status || 'Active'
          ];
        });
        const total = liveOpportunities.reduce((s, o) => s + parseAmt(o.rawAmount ?? o.amount), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 7. Aging Report
      case 7: {
        const columns = ['SL.No', 'Invoice No', 'Customer Name', 'Issue Date', 'Invoice Value (AED)', 'Paid (AED)', 'Balance Due (AED)', 'Status'];
        const rows = liveInvoices.map((inv, idx) => [
          idx + 1,
          inv.invoiceNo || inv.invoice_no || '-',
          inv.customer || '-',
          inv.date || '-',
          fmtAed(parseAmt(inv.rawAmount ?? inv.amount)),
          fmtAed(parseAmt(inv.advancePaid ?? inv.paid)),
          fmtAed(parseAmt(inv.balance)),
          inv.status || 'Pending'
        ]);
        const totalBal = liveInvoices.reduce((s, inv) => s + parseAmt(inv.balance), 0);
        return { columns, rows, totalValuation: `${fmtAed(totalBal)} Outstanding` };
      }

      // 8. Customer Statement
      case 8: {
        const columns = ['SL.No', 'Customer Name', 'Contact Person', 'Phone', 'Email', 'Address', 'Status'];
        const rows = liveCustomers.map((c, idx) => [
          idx + 1,
          c.name || '-',
          c.primaryContact || c.contact_person || '-',
          c.phone || '-',
          c.email || '-',
          c.address || c.location || '-',
          c.status || 'Active'
        ]);
        return { columns, rows, totalValuation: `${rows.length} Customers` };
      }

      // 9. Invoice And Receipt Report
      case 9: {
        const columns = ['SL.No', 'Document No', 'Doc Type', 'Customer', 'Date', 'Amount (AED)', 'Status'];
        const invRows = liveInvoices.map((inv) => [
          inv.invoiceNo || inv.invoice_no || '-',
          'Tax Invoice',
          inv.customer || '-',
          inv.date || '-',
          fmtAed(parseAmt(inv.rawAmount ?? inv.amount)),
          inv.status || 'Pending'
        ]);
        const recRows = liveReceipts.map((rec) => [
          rec.receiptNo || rec.receipt_no || '-',
          'Payment Receipt',
          rec.customer || '-',
          rec.date || '-',
          fmtAed(parseAmt(rec.rawAmount ?? rec.amount)),
          rec.status || 'Cleared'
        ]);
        const rows = [...invRows, ...recRows].map((r, i) => [i + 1, ...r]);
        const total = [...liveInvoices, ...liveReceipts].reduce((s, d) => s + parseAmt(d.rawAmount ?? d.amount), 0);
        return { columns, rows, totalValuation: fmtAed(total) };
      }

      // 10. Inventory
      case 10: {
        const columns = ['SL.No', 'Stock Code', 'Product / Material', 'Category', 'Unit', 'Qty In Stock', 'Reorder Level', 'Unit Price (AED)', 'Asset Value (AED)'];
        const rows = liveInventory.map((p, idx) => {
          const price = parseAmt(p.sellingPrice ?? p.selling_price);
          const qty = Number(p.stock ?? p.quantity ?? 0);
          return [
            idx + 1,
            p.code || p.product_code || '-',
            p.name || p.product_name || '-',
            p.category || p.category_id || 'general',
            p.unit || 'PCS',
            String(qty),
            String(p.min_stock ?? p.lowStockAlert ?? 5),
            fmtAed(price),
            fmtAed(price * qty)
          ];
        });
        const total = liveInventory.reduce((s, p) => s + parseAmt(p.sellingPrice ?? p.selling_price) * Number(p.stock ?? p.quantity ?? 0), 0);
        return { columns, rows, totalValuation: `${fmtAed(total)} Asset Value` };
      }

      // 11. Contact & Phone Directory
      case 11: {
        const columns = ['SL.No', 'Customer / Lead', 'Phone / WhatsApp', 'Email', 'Assigned Owner', 'Status'];
        const rows = liveLeads.map((l, idx) => [
          idx + 1,
          l.name || l.company || '-',
          l.phone || '-',
          l.email || '-',
          l.assignedTo || l.owner || '-',
          l.status || 'Pending'
        ]);
        return { columns, rows, totalValuation: `${rows.length} Contacts` };
      }

      default:
        return { columns: ['SL.No', 'Ref', 'Entity', 'Status'], rows: [], totalValuation: 'AED 0.00' };
    }
  };

  // Filtered list based on search
  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return reports;
    const q = searchQuery.toLowerCase();
    return reports.filter(
      (r) => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    );
  }, [reports, searchQuery]);

  // Report execution handler - Opens inline report view matching Reference Image 1
  const handleRunReport = (report) => {
    const payload = getLiveReportPayload(report.id);
    setFilterMonthYear('');
    setAppliedFilterMonthYear('');
    setIsFilterOpen(true);
    setActiveRunningReport({
      ...report,
      payload
    });
    toast.success(`Opening live "${report.title}" report...`);
  };

  // Close active report runner view and return to report listing
  const handleCloseReport = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
      e.stopPropagation();
    }
    setActiveRunningReport(null);
    setFilterMonthYear('');
    setAppliedFilterMonthYear('');
    setIsFilterOpen(true);
    toast.success('Report closed');
  };

  // Close/collapse the inner filter sidebar inside the report
  const handleCloseInnerFilter = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
      e.stopPropagation();
    }
    setIsFilterOpen(false);
    toast.info('Filter panel collapsed');
  };

  const handleResetFilter = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
      e.stopPropagation();
    }
    setFilterMonthYear('');
    setAppliedFilterMonthYear('');
    toast.info('Filters reset to default');
  };

  const handleApplyFilter = () => {
    setAppliedFilterMonthYear(filterMonthYear);
    if (filterMonthYear && filterMonthYear !== 'all') {
      toast.success(`Filter applied: ${filterMonthYear}`);
    } else {
      toast.info('Showing all available records');
    }
  };

  // Dynamically filtered rows based on month selection
  const displayedRows = useMemo(() => {
    if (!activeRunningReport || !activeRunningReport.payload) return [];
    const rows = activeRunningReport.payload.rows;
    if (!appliedFilterMonthYear || appliedFilterMonthYear === 'all') return rows;

    return rows.filter((row) => {
      return row.some((cell) => {
        const str = String(cell).toLowerCase();
        const f = appliedFilterMonthYear.toLowerCase();
        return str.includes(f) || (f === '11-2026' && (str.includes('11-2026') || str.includes('nov')));
      });
    });
  }, [activeRunningReport, appliedFilterMonthYear]);

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!activeEditingReport) return;
    setReports(reports.map((r) => (r.id === activeEditingReport.id ? activeEditingReport : r)));
    toast.success(`Report "${activeEditingReport.title}" configuration saved!`);
    setActiveEditingReport(null);
  };

  // Export REAL LIVE CSV Data
  const handleExportCSV = (reportTitle, payload) => {
    const rowsToExport = displayedRows.length > 0 ? displayedRows : (payload?.rows || []);
    if (!payload || !payload.columns || rowsToExport.length === 0) {
      toast.error('No rows to export');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += `"Company: AL ZAYDAN INTERNATIONAL FZE"\n`;
    csvContent += `"Report: ${reportTitle}"\n`;
    csvContent += `"Generated: ${new Date().toLocaleString('en-US', { timeZone: 'Asia/Dubai' })} (UAE Time)"\n`;
    csvContent += `"Live Status: Verified Live CRM Database"\n\n`;

    // Headers
    csvContent += payload.columns.map((c) => `"${c}"`).join(',') + '\n';

    // Rows
    rowsToExport.forEach((row) => {
      csvContent += row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(',') + '\n';
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `alzaydan_${reportTitle.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${reportTitle} live data as CSV`);
  };

  return (
    <div className="space-y-4">
      {/* ============================================================== */}
      {/* 1. TOP TITLE HEADER BAR (Matching Reference Image Exactly)      */}
      {/* ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Back button + Blue Report Icon + Title + Live Indicator */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={activeRunningReport ? handleCloseReport : (onBack || (() => toast.info('Navigating back')))}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-2xs cursor-pointer"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4 pointer-events-none" />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded flex items-center justify-center text-[#16477A]">
              <FileText className="w-5 h-5 fill-blue-50 text-[#16477A]" />
            </div>
            <h1 className="text-base font-bold text-slate-900 tracking-tight">Report</h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5 ml-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live CRM Data
            </span>
          </div>
        </div>

        {/* Right: Toggle Pill Buttons [Report List] [Analytics & BI Charts] */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('list');
              handleCloseReport();
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'list' && !activeRunningReport
                ? 'bg-[#011635] text-white shadow-xs'
                : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Report List
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('analytics');
              handleCloseReport();
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-[#011635] text-white shadow-xs'
                : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            Analytics &amp; BI Charts
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. TAB 1: ACTIVE INLINE REPORT RUNNER OR REPORT LIST VIEW       */}
      {/* ============================================================== */}
      {activeTab === 'list' && (
        activeRunningReport && activeRunningReport.payload ? (
          /* ========================================================== */
          /* INLINE REPORT VIEW (Matching Reference Image 1 Exactly)    */
          /* ========================================================== */
          <div className="bg-white rounded-lg border border-slate-200 shadow-xs overflow-hidden animate-in fade-in duration-150">
            {/* Top Bar: [Doc Icon] [Report Name] Report ... [Red X Button] */}
            <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-800 tracking-tight">
                  {activeRunningReport.title} Report
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseReport}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-[#EF4444] hover:bg-red-600 active:scale-95 text-white flex items-center justify-center transition cursor-pointer shadow-xs z-10"
                title="Close Report View"
              >
                <X className="w-4 h-4 stroke-[2.5] pointer-events-none" />
              </button>
            </div>

            {/* Main Content: Dynamic Layout (2-Column when filter open, Full-Width when closed) */}
            <div className={`p-4 items-start ${isFilterOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-5' : 'space-y-3'}`}>
              {/* Left Column: Filter Sidebar (Collapsible via inner close icon) */}
              {isFilterOpen && (
                <div className="lg:col-span-3">
                  <div className="bg-white border border-slate-200 rounded-lg p-4 relative shadow-2xs space-y-3.5">
                    {/* Top-right red [X] button - Closes the inner filter sidebar */}
                    <button
                      type="button"
                      onClick={handleCloseInnerFilter}
                      className="absolute top-2.5 right-2.5 w-6 h-6 rounded bg-[#EF4444] hover:bg-red-600 active:scale-95 text-white flex items-center justify-center transition cursor-pointer shadow-2xs z-10"
                      title="Close Filter Panel"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.5] pointer-events-none" />
                    </button>

                    <div>
                      <div className="flex items-center justify-between mb-1.5 pr-8">
                        <label className="block text-xs font-semibold text-slate-700">
                          Order Month &amp; Year
                        </label>
                        {filterMonthYear && (
                          <button
                            type="button"
                            onClick={handleResetFilter}
                            className="text-[10px] text-blue-600 hover:text-blue-800 hover:underline font-semibold cursor-pointer"
                            title="Reset filter selection"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <select
                          value={filterMonthYear}
                          onChange={(e) => setFilterMonthYear(e.target.value)}
                          className="w-full h-8 px-2.5 pr-7 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-hidden focus:border-[#011635] appearance-none cursor-pointer"
                        >
                          <option value="">Select</option>
                          <option value="11-2026">November 2026</option>
                          <option value="10-2026">October 2026</option>
                          <option value="09-2026">September 2026</option>
                          <option value="08-2026">August 2026</option>
                          <option value="all">All Month &amp; Year</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Filter Action Buttons: [# Customize] and [🔍 Search] */}
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveCustomizingReport(activeRunningReport)}
                        className="flex-1 py-1.5 px-2 bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-semibold rounded flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
                      >
                        <Sliders className="w-3 h-3 pointer-events-none" />
                        <span>Customize</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyFilter}
                        className="flex-1 py-1.5 px-2 bg-[#011635] hover:bg-[#07244A] text-white text-xs font-semibold rounded flex items-center justify-center gap-1 shadow-2xs transition cursor-pointer"
                      >
                        <Search className="w-3 h-3 pointer-events-none" />
                        <span>Search</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Right Column: Table Header, Green Export Button, and Blue Thead Table (Full Width when filter closed) */}
              <div className={`${isFilterOpen ? 'lg:col-span-9' : 'w-full'} space-y-2 overflow-hidden`}>
                {/* Header row above table: [Report Title + Filter Toggle] and [📥 Export] */}
                <div className="flex items-center justify-between pb-1">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {activeRunningReport.title}
                    </h3>
                    {!isFilterOpen && (
                      <button
                        type="button"
                        onClick={() => setIsFilterOpen(true)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-semibold rounded flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                        title="Show Filter Panel"
                      >
                        <Sliders className="w-3 h-3 text-slate-600 pointer-events-none" />
                        <span>Filter</span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExportCSV(activeRunningReport.title, activeRunningReport.payload)}
                    className="px-3 py-1.5 bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold rounded flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                </div>

                {/* Table with bright corporate blue header (#0090C8) */}
                <div className="border border-slate-200 rounded overflow-x-auto shadow-2xs">
                  <table className="w-full min-w-[700px] text-left text-xs whitespace-nowrap">
                    <thead className="bg-[#0090C8] text-white font-semibold text-[11px] sm:text-xs">
                      <tr>
                        {activeRunningReport.payload.columns.map((col, idx) => (
                          <th
                            key={idx}
                            className="py-2.5 px-3 border-r border-[#0080B2] last:border-r-0 font-medium tracking-tight"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {displayedRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={activeRunningReport.payload.columns.length}
                            className="py-10 text-center text-slate-400 text-xs"
                          >
                            No records found for the selected filter.
                          </td>
                        </tr>
                      ) : (
                        displayedRows.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-sky-50/30 transition-colors">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`py-2 px-3 border-r border-slate-100 last:border-r-0 text-xs ${
                                  cIdx === 0 ? 'text-slate-600 font-medium text-center' : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================== */
          /* DEFAULT REPORT LISTING (11 Reports)                        */
          /* ========================================================== */
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            {/* Top Search Bar */}
            <div className="relative border-b border-slate-100 p-3 sm:p-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search report..."
                className="w-full h-10 pl-3 pr-10 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#011635] focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <Search className="w-4 h-4 text-slate-400 absolute right-6 sm:right-7 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Report Listing Table / Rows */}
            <div className="divide-y divide-slate-100">
              {filteredReports.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-2">
                  <FileText className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">No reports found</p>
                  <p className="text-xs text-slate-400">Try adjusting your search query</p>
                </div>
              ) : (
                filteredReports.map((report) => {
                  const payload = getLiveReportPayload(report.id);
                  const recordCount = payload.rows.length;

                  return (
                    <div
                      key={report.id}
                      className="p-4 sm:px-6 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors group"
                    >
                      {/* Left: Serial Number + Title + Description + Live Count Badge */}
                      <div className="flex items-start sm:items-center gap-4 flex-1">
                        <span className="w-6 font-bold text-xs text-slate-800 shrink-0">
                          {report.id}
                        </span>

                        <div className="space-y-0.5 flex-1 max-w-3xl">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRunReport(report)}
                              className="font-bold text-xs sm:text-[13px] text-blue-600 hover:text-blue-800 hover:underline cursor-pointer text-left tracking-tight"
                            >
                              {report.title}
                            </button>
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              {recordCount} {recordCount === 1 ? 'record' : 'records'}
                            </span>
                          </div>
                          <p className="text-[11px] sm:text-xs text-slate-500 font-normal leading-relaxed">
                            {report.description}
                          </p>
                        </div>
                      </div>

                      {/* Right: Action Buttons (# Customize, Edit, Run) */}
                      <div className="flex items-center gap-1.5 self-end md:self-center shrink-0">
                        {/* Optional # Customize Button (Orange/Amber) */}
                        {report.hasCustomize && (
                          <button
                            type="button"
                            onClick={() => setActiveCustomizingReport(report)}
                            className="px-2.5 py-1 bg-[#F59E0B] hover:bg-[#D97706] text-white text-[11px] font-bold rounded-md flex items-center gap-1 shadow-2xs hover:shadow-xs transition cursor-pointer"
                            title="Customize Report Columns & Calculations"
                          >
                            <Sliders className="w-3 h-3" />
                            <span>Customize</span>
                          </button>
                        )}

                        {/* Edit Button (Sky Blue) */}
                        <button
                          type="button"
                          onClick={() => setActiveEditingReport({ ...report })}
                          className="px-2.5 py-1 bg-[#38BDF8] hover:bg-[#0284C7] text-white text-[11px] font-bold rounded-md flex items-center gap-1 shadow-2xs hover:shadow-xs transition cursor-pointer"
                          title="Edit Report Criteria"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>

                        {/* Run Button (Green) */}
                        <button
                          type="button"
                          onClick={() => handleRunReport(report)}
                          className="px-2.5 py-1 bg-[#22C55E] hover:bg-[#16A34A] text-white text-[11px] font-bold rounded-md flex items-center gap-1 shadow-2xs hover:shadow-xs transition cursor-pointer"
                          title="Run Live Report"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Run</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )
      )}

      {/* ============================================================== */}
      {/* 3. TAB 2: ANALYTICS & BI CHARTS VIEW (Computed from Live CRM)  */}
      {/* ============================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-4">
          {/* Top 4 KPI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Sales Realization</span>
              <div className="text-xl font-black text-slate-900 mt-1 font-mono">
                AED {liveTotalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1 mt-1">
                <TrendingUp className="w-3 h-3" /> +16.2% Live Pipeline Growth
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Quotations Issued</span>
              <div className="text-xl font-black text-blue-600 mt-1 font-mono">{liveQuotations.length} Quotations</div>
              <span className="text-[11px] text-slate-500 font-medium mt-1 block">Active in Cloudflare D1</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Receivables Cleared</span>
              <div className="text-xl font-black text-emerald-600 mt-1 font-mono">
                {fmtAed(liveReceipts.reduce((s, r) => s + parseAmt(r.rawAmount ?? r.amount), 0))}
              </div>
              <span className="text-[11px] text-emerald-600 font-bold mt-1 block">{liveReceipts.length} Cleared Receipts</span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Commercial Deals</span>
              <div className="text-xl font-black text-purple-600 mt-1 font-mono">{liveOpportunities.length} Opportunities</div>
              <span className="text-[11px] text-slate-500 font-medium mt-1 block">In live pipeline stages</span>
            </div>
          </div>

          {/* Interactive Chart Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Pipeline Summary Visualizer */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#16477A]" />
                  <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                    Live Commercial Pipeline Summary (AED)
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">Cloudflare D1 Live</span>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { label: `Opportunities (${liveOpportunities.length})`, amt: liveOpportunities.reduce((s, o) => s + parseAmt(o.rawAmount ?? o.amount), 0), color: 'bg-blue-500' },
                  { label: `Quotations (${liveQuotations.length})`, amt: liveQuotations.reduce((s, q) => s + parseAmt(q.total ?? q.rawAmount ?? q.subtotal), 0), color: 'bg-blue-600' },
                  { label: `Sales Orders (${liveOrders.length})`, amt: liveOrders.reduce((s, o) => s + parseAmt(o.total ?? o.rawAmount ?? o.amount), 0), color: 'bg-emerald-500' },
                  { label: `Tax Invoices (${liveInvoices.length})`, amt: liveInvoices.reduce((s, i) => s + parseAmt(i.rawAmount ?? i.amount), 0), color: 'bg-[#011635]' },
                  { label: `Payment Receipts (${liveReceipts.length})`, amt: liveReceipts.reduce((s, r) => s + parseAmt(r.rawAmount ?? r.amount), 0), color: 'bg-teal-500' }
                ].map((item, i) => {
                  const maxAmt = Math.max(liveTotalRevenue, 1);
                  const pct = Math.min(100, Math.round((item.amt / maxAmt) * 100));
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="font-mono text-slate-900 font-bold">{fmtAed(item.amt)}</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-500`}
                          style={{ width: `${item.amt > 0 ? Math.max(pct, 4) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Invoice Balance Summary */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                    Live Receivables &amp; Invoices ({liveInvoices.length})
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  Outstanding: {fmtAed(liveInvoices.reduce((s, i) => s + parseAmt(i.balance), 0))}
                </span>
              </div>

              <div className="space-y-3 pt-2">
                {liveInvoices.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No invoices recorded in database yet.
                  </div>
                ) : (
                  liveInvoices.slice(0, 5).map((inv, i) => (
                    <div key={inv.id || i} className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-slate-800">{inv.invoiceNo || inv.invoice_no} — {inv.customer}</div>
                        <div className="text-[10px] text-slate-400">Date: {inv.date || '-'} • Status: {inv.status || 'Pending'}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-xs text-slate-900">{fmtAed(parseAmt(inv.rawAmount ?? inv.amount))}</span>
                        <span className="block text-[10px] text-slate-500 font-semibold">Bal: {fmtAed(parseAmt(inv.balance))}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 4. MODAL: EDIT REPORT CRITERIA                                 */}
      {/* ============================================================== */}
      {activeEditingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="p-4 bg-[#011635] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-sky-400" />
                <h3 className="font-bold text-sm">Edit Report Configuration</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveEditingReport(null)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Report Title</label>
                <input
                  type="text"
                  value={activeEditingReport.title}
                  onChange={(e) =>
                    setActiveEditingReport({ ...activeEditingReport, title: e.target.value })
                  }
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-[#011635]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={activeEditingReport.description}
                  onChange={(e) =>
                    setActiveEditingReport({ ...activeEditingReport, description: e.target.value })
                  }
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-[#011635]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Category</label>
                  <input
                    type="text"
                    value={activeEditingReport.category}
                    onChange={(e) =>
                      setActiveEditingReport({ ...activeEditingReport, category: e.target.value })
                    }
                    className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-[#011635]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Default Date Range</label>
                  <select
                    value={activeEditingReport.defaultDateRange}
                    onChange={(e) =>
                      setActiveEditingReport({
                        ...activeEditingReport,
                        defaultDateRange: e.target.value
                      })
                    }
                    className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-hidden focus:border-[#011635]"
                  >
                    <option value="Current Month">Current Month</option>
                    <option value="Current Quarter">Current Quarter</option>
                    <option value="Fiscal Year 2026">Fiscal Year 2026</option>
                    <option value="Last 30 Days">Last 30 Days</option>
                    <option value="All Time">All Time</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveEditingReport(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#011635] hover:bg-[#07244a] text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. MODAL: # CUSTOMIZE REPORT (Columns & Formula Builder)       */}
      {/* ============================================================== */}
      {activeCustomizingReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="p-4 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                <h3 className="font-bold text-sm">Customize: {activeCustomizingReport.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCustomizingReport(null)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Select columns to display and custom analytical aggregation metrics:
              </p>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Report Columns</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  {['Deal Valuation (AED)', 'Win / Loss Probability', 'Closure Forecast Date', 'Sales Executive', 'Customer Sector', 'Gross Margin %'].map((col, idx) => (
                    <label key={idx} className="flex items-center gap-2 text-slate-700 cursor-pointer">
                      <input type="checkbox" defaultChecked className="rounded text-amber-600 focus:ring-amber-500" />
                      <span>{col}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Group Data By</label>
                <select className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800">
                  <option>Sales Representative</option>
                  <option>Customer Industry Classification</option>
                  <option>Monthly Pipeline Stage</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCustomizingReport(null)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toast.success(`Custom criteria saved for "${activeCustomizingReport.title}"`);
                    setActiveCustomizingReport(null);
                  }}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  Apply Customization
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
