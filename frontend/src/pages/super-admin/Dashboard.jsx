import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import {
  X,
  Plus,
  Target,
  Bell,
  Package
} from 'lucide-react';

import Sidebar from './layout/Sidebar';
import Header from './layout/Header';
import SummaryCards from './overview/SummaryCards';
import CommercialPipelineBar from './overview/CommercialPipelineBar';
import RecentLeads from './overview/RecentLeads';
import PendingTasks from './overview/PendingTasks';
import AddEmployeeModal from './overview/AddEmployeeModal';
import SalesView from './sales/SalesView';
import CreateSalesModal from './sales/CreateSalesModal';
import { normalizeOpportunity, buildCustomerRecordFromLead } from '../../utils/salesUtils';
import TaskManager from './tasks/TaskManager';
import LeadManager from './leads/LeadManager';
import CustomerManager from './customers/CustomerManager';
import ReportManager from './reports/ReportManager';
import UsersDirectoryView from './users/UsersDirectoryView';
import SettingsView from './settings/SettingsView';
import InventoryView from './inventory/InventoryView';
import SupplierManager from './suppliers/SupplierManager';
import {
  getStoredUsers,
  syncUsersFromD1,
  isSalesExecutive,
  filterTasksByRole,
  filterLeadsByRole,
  canAccessSettings,
  canAccessReports
} from '../../utils/userDirectory';
import {
  refreshSessionFromApi,
  fetchLeadsFromApi,
  saveLeadToApi,
  fetchCustomersFromApi,
  saveCustomerToApi,
  fetchOpportunitiesFromApi,
  saveOpportunityToApi,
  fetchQuotationsFromApi,
  fetchOrdersFromApi,
  fetchInvoicesFromApi,
  fetchReceiptsFromApi,
  fetchTasksFromApi,
  saveTaskToApi
} from '../../api/crmApi';
import { syncInventoryFromD1 } from '../../utils/inventoryStorage';

export default function SuperAdminDashboard({
  initialNav = 'Dashboard',
  initialCustomerSubTab = 'Customer',
  initialSupplierSubTab = 'Supplier',
  initialSalesSubTab = 'Opportunity'
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const stored = localStorage.getItem('alzaydan_current_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // Authentication Guard: Redirect to /login if user is not authenticated
  useEffect(() => {
    const stored = localStorage.getItem('alzaydan_current_user');
    if (!stored) {
      navigate('/login', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const handleUpdate = () => {
      try {
        const stored = localStorage.getItem('alzaydan_current_user');
        if (stored) setCurrentUser(JSON.parse(stored));
        setEmployees(getStoredUsers());
        const savedTasks = localStorage.getItem('alzaydan_crm_task_list');
        if (savedTasks) setTasks(JSON.parse(savedTasks));
      } catch {}
    };
    window.addEventListener('alzaydan_user_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('alzaydan_user_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  const isRep = isSalesExecutive(currentUser);
  const canSettings = canAccessSettings(currentUser);
  const canReports = canAccessReports(currentUser);

  // Navigation & UI State
  const [activeNav, setActiveNav] = useState(() => {
    if (isSalesExecutive(currentUser) && (initialNav === 'Employees' || initialNav === 'Users')) {
      return 'Dashboard';
    }
    if (!canAccessSettings(currentUser) && initialNav === 'Settings') {
      return 'Dashboard';
    }
    if (!canAccessReports(currentUser) && initialNav === 'Reports') {
      return 'Dashboard';
    }
    return initialNav;
  });

  const [supplierSubTab, setSupplierSubTab] = useState(initialSupplierSubTab);

  // Guard against unauthorized access to /employees, /users, /reports, or /settings
  useEffect(() => {
    if (isRep && (activeNav === 'Employees' || activeNav === 'Users' || location.pathname === '/employees' || location.pathname === '/users')) {
      setActiveNav('Dashboard');
      navigate('/dashboard', { replace: true });
    }
    if (!canSettings && (activeNav === 'Settings' || location.pathname === '/settings')) {
      setActiveNav('Dashboard');
      navigate('/dashboard', { replace: true });
    }
    if (!canReports && (activeNav === 'Reports' || location.pathname === '/reports')) {
      setActiveNav('Dashboard');
      navigate('/dashboard', { replace: true });
    }
  }, [isRep, canSettings, canReports, activeNav, location.pathname, navigate]);

  useEffect(() => {
    const routeByNav = {
      Dashboard: '/dashboard',
      Tasks: '/tasks',
      Leads: '/leads',
      Customers: '/customers',
      Employees: '/employees',
      Users: '/users',
      Sales: '/sales',
      Inventory: '/inventory',
      Suppliers: supplierSubTab === 'Contact' ? '/suppliers/contacts' : '/suppliers',
      Purchase: '/inventory',
      ...(canReports ? { Reports: '/reports' } : {}),
      ...(canSettings ? { Settings: '/settings' } : {})
    };
    const targetPath = routeByNav[activeNav];
    if (targetPath && location.pathname !== targetPath) {
      navigate(targetPath, { replace: true });
    }
  }, [activeNav, supplierSubTab, location.pathname, navigate]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [salesSubTab, setSalesSubTab] = useState(initialSalesSubTab);
  const [customerSubTab, setCustomerSubTab] = useState(initialCustomerSubTab);
  const [navResetNonce, setNavResetNonce] = useState(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeNav, salesSubTab, customerSubTab, supplierSubTab, navResetNonce]);

  // Interactive Live Data States (Database-First from Cloudflare D1, Zero Mock Data)
  const [tasks, setTasks] = useState([]);
  const [leads, setLeads] = useState([]);
  const [_activities, setActivities] = useState([]);
  const [employees, setEmployees] = useState(() => getStoredUsers());
  const [customers, setCustomers] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [receipts, setReceipts] = useState([]);
  // Delivery notes have no backend table yet, so they are kept in this browser.
  const [deliveryNotes, setDeliveryNotes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('alzaydan_delivery_notes') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('alzaydan_delivery_notes', JSON.stringify(deliveryNotes));
    } catch {
      /* storage full or unavailable */
    }
  }, [deliveryNotes]);
  const [salesTransactions, setSalesTransactions] = useState([]);

  // Load all live company records from Cloudflare D1 on mount
  const loadDashboardData = async () => {
    try {
      const [
        apiUsers,
        apiLeads,
        apiCustomers,
        apiOpps,
        apiQuots,
        apiOrders,
        apiInvoices,
        apiReceipts,
        apiTasks
      ] = await Promise.all([
        syncUsersFromD1().catch(() => null),
        fetchLeadsFromApi().catch(() => null),
        fetchCustomersFromApi().catch(() => null),
        fetchOpportunitiesFromApi().catch(() => null),
        fetchQuotationsFromApi().catch(() => null),
        fetchOrdersFromApi().catch(() => null),
        fetchInvoicesFromApi().catch(() => null),
        fetchReceiptsFromApi().catch(() => null),
        fetchTasksFromApi().catch(() => null),
        syncInventoryFromD1().catch(() => null)
      ]);

      if (Array.isArray(apiUsers)) setEmployees(apiUsers);
      if (Array.isArray(apiLeads)) setLeads(apiLeads);
      if (Array.isArray(apiCustomers)) setCustomers(apiCustomers);
      if (Array.isArray(apiOpps)) {
        setOpportunities(apiOpps.map(normalizeOpportunity).filter(Boolean));
      }
      if (Array.isArray(apiQuots)) setQuotations(apiQuots);
      if (Array.isArray(apiOrders)) setOrders(apiOrders);
      if (Array.isArray(apiInvoices)) setInvoices(apiInvoices);
      if (Array.isArray(apiReceipts)) setReceipts(apiReceipts);
      if (Array.isArray(apiTasks)) setTasks(apiTasks);
    } catch {}
  };

  useEffect(() => {
    if (currentUser?.id || currentUser?.email) {
      refreshSessionFromApi(currentUser.id || currentUser.email)
        .then((res) => {
          if (res?.success && res?.user) {
            localStorage.setItem('alzaydan_current_user', JSON.stringify(res.user));
            setCurrentUser(res.user);
          }
        })
        .catch(() => {});
    }
    loadDashboardData();
  }, []);

  // Re-sync live states when child views create/edit/delete records
  useEffect(() => {
    const handleLeadSync = () => fetchLeadsFromApi().then((d) => Array.isArray(d) && setLeads(d)).catch(() => {});
    const handleCustSync = () => fetchCustomersFromApi().then((d) => Array.isArray(d) && setCustomers(d)).catch(() => {});
    const handleSalesSync = () => {
      fetchOpportunitiesFromApi()
        .then((d) => Array.isArray(d) && setOpportunities(d.map(normalizeOpportunity).filter(Boolean)))
        .catch(() => {});
      fetchQuotationsFromApi().then((d) => Array.isArray(d) && setQuotations(d)).catch(() => {});
      fetchOrdersFromApi().then((d) => Array.isArray(d) && setOrders(d)).catch(() => {});
      fetchInvoicesFromApi().then((d) => Array.isArray(d) && setInvoices(d)).catch(() => {});
      fetchReceiptsFromApi().then((d) => Array.isArray(d) && setReceipts(d)).catch(() => {});
    };
    const handleTaskSync = () => fetchTasksFromApi().then((d) => Array.isArray(d) && setTasks(d)).catch(() => {});

    window.addEventListener('alzaydan_lead_updated', handleLeadSync);
    window.addEventListener('alzaydan_customer_updated', handleCustSync);
    window.addEventListener('alzaydan_sales_sync', handleSalesSync);
    window.addEventListener('alzaydan_quotation_updated', handleSalesSync);
    window.addEventListener('alzaydan_order_updated', handleSalesSync);
    window.addEventListener('alzaydan_task_updated', handleTaskSync);
    return () => {
      window.removeEventListener('alzaydan_lead_updated', handleLeadSync);
      window.removeEventListener('alzaydan_customer_updated', handleCustSync);
      window.removeEventListener('alzaydan_sales_sync', handleSalesSync);
      window.removeEventListener('alzaydan_quotation_updated', handleSalesSync);
      window.removeEventListener('alzaydan_order_updated', handleSalesSync);
      window.removeEventListener('alzaydan_task_updated', handleTaskSync);
    };
  }, []);

  // Modal States for Quick Actions
  const [activeModal, setActiveModal] = useState(null); // 'add-employee' | 'create-lead' | 'add-customer' | 'create-task'
  const [isCreateSalesModalOpen, setIsCreateSalesModalOpen] = useState(false);
  const [salesCreateType, setSalesCreateType] = useState('Opportunity');
  const [tempName, setTempName] = useState('');
  const [tempCompany, setTempCompany] = useState('');
  const [tempAssignee, setTempAssignee] = useState('');

  // Task Toggle Handler
  const handleToggleTask = (taskId) => {
    setTasks((prev) => {
      const updated = prev.map((t) => {
        if (t.id === taskId) {
          const nextTask = { ...t, completed: !t.completed, status: !t.completed ? 'Completed' : 'Pending' };
          saveTaskToApi(nextTask).catch(() => {});
          return nextTask;
        }
        return t;
      });
      return updated;
    });
  };

  // Full Employee Registration Handler
  const handleAddNewEmployee = (newEmp) => {
    setEmployees((prev) => [newEmp, ...prev]);
    setActivities((prev) => [
      {
        id: Date.now(),
        title: 'New employee added',
        desc: `${newEmp.name} joined as ${newEmp.position}`,
        time: 'Just now',
        iconType: 'user-plus',
        iconColor: 'text-blue-600',
        iconBg: 'bg-blue-50'
      },
      ...prev
    ]);
  };

  const handleCreateLeadSubmit = async (e) => {
    e.preventDefault();
    if (!tempName.trim() || !tempCompany.trim()) return;

    const assignedEmp = tempAssignee || currentUser?.name || employees[0]?.name || 'Super Admin';
    const initials = assignedEmp
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'U';

    const newLead = {
      id: `lead-${Date.now()}`,
      name: tempName.trim(),
      contactName: tempName.trim(),
      customerName: tempCompany.trim(),
      company: tempCompany.trim(),
      status: 'New',
      statusColor: 'bg-blue-50 text-blue-600 border-blue-200',
      assignedTo: assignedEmp,
      owner: assignedEmp,
      createdBy: currentUser?.name || assignedEmp,
      assignedInitials: initials,
      avatarBg: 'bg-emerald-600 text-white'
    };

    const autoCust = buildCustomerRecordFromLead({
      customerName: tempCompany.trim(),
      contactName: tempName.trim(),
      owner: assignedEmp,
      existingCustomers: customers
    });

    try {
      await Promise.all([
        saveLeadToApi(newLead),
        autoCust ? saveCustomerToApi(autoCust) : Promise.resolve()
      ]);
      setLeads((prev) => [newLead, ...prev]);
      if (autoCust) {
        setCustomers((prev) => [
          autoCust,
          ...prev.filter((c) => String(c.id) !== String(autoCust.id) && (c.name || '').toLowerCase() !== autoCust.name.toLowerCase())
        ]);
      }
      window.dispatchEvent(new Event('alzaydan_lead_updated'));
      window.dispatchEvent(new Event('alzaydan_customer_updated'));
      toast.success(`Lead & Customer "${newLead.company}" created and saved!`);
      setTempName('');
      setTempCompany('');
      setActiveModal(null);
    } catch (err) {
      toast.error(err?.message || 'Failed to save lead and customer to database');
    }
  };

  const handleAddCustomerSubmit = (e) => {
    e.preventDefault();
    if (!tempCompany.trim()) return;

    const newCust = {
      id: `cust-${Date.now()}`,
      name: tempCompany.trim(),
      primaryContact: tempName.trim() || 'General Representative',
      contact: tempName.trim() || 'General Representative',
      industry: 'Commercial Trading',
      country: 'United Arab Emirates',
      owner: currentUser?.name || employees[0]?.name || 'Super Admin',
      status: 'Active'
    };

    setCustomers((prev) => [newCust, ...prev]);
    saveCustomerToApi(newCust)
      .then(() => window.dispatchEvent(new Event('alzaydan_customer_updated')))
      .catch(() => toast.error('Failed to save customer to database'));
    setActivities((prev) => [
      {
        id: Date.now(),
        title: 'New customer created',
        desc: newCust.name,
        time: 'Just now',
        iconType: 'user-check',
        iconColor: 'text-emerald-600',
        iconBg: 'bg-emerald-50'
      },
      ...prev
    ]);

    toast.success(`Customer "${newCust.name}" onboarded!`);
    setTempName('');
    setTempCompany('');
    setActiveModal(null);
  };

  const handleCreateTaskSubmit = (e) => {
    e.preventDefault();
    if (!tempName.trim()) return;

    const assignedEmp = tempAssignee || employees[0]?.name || currentUser?.name || 'Super Admin';
    const newTask = {
      id: `task-${Date.now()}`,
      title: tempName.trim(),
      assignedTo: assignedEmp,
      assignee: assignedEmp,
      createdBy: currentUser?.name || assignedEmp,
      status: 'Pending',
      completed: false
    };

    setTasks((prev) => [newTask, ...prev]);
    saveTaskToApi(newTask)
      .then(() => window.dispatchEvent(new Event('alzaydan_task_updated')))
      .catch(() => toast.error('Failed to save task to database'));
    toast.success(`Task created and assigned to ${assignedEmp}!`);
    setTempName('');
    setTempAssignee('');
    setActiveModal(null);
  };

  const handleSignOut = () => {
    try {
      localStorage.removeItem('alzaydan_current_user');
      sessionStorage.clear();
    } catch {
      // ignore
    }
    toast.success('Signed out from Super Admin Console');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 antialiased font-sans flex overflow-x-hidden">
      <Toaster position="top-right" richColors />

      {/* Left Sidebar (Matching Reference: Crisp White, Blue Active Item) */}
      <Sidebar
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        salesSubTab={salesSubTab}
        setSalesSubTab={setSalesSubTab}
        customerSubTab={customerSubTab}
        setCustomerSubTab={setCustomerSubTab}
        supplierSubTab={supplierSubTab}
        setSupplierSubTab={setSupplierSubTab}
        onTriggerNavReset={() => setNavResetNonce((n) => n + 1)}
      />

      {/* Main Content Area (Offset by Sidebar lg:pl-64) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Header */}
        <Header
          setSidebarOpen={setSidebarOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSignOut={handleSignOut}
        />

        {/* Main Canvas Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 space-y-5">
          {/* Active Navigation: Dashboard Overview */}
          {activeNav === 'Dashboard' && (
            <>
              {/* Row 1: 4 KPI Summary Cards */}
              <SummaryCards
                onSelectMetric={(tab) => setActiveNav(tab)}
                employeesCount={employees.length}
                leadsCount={filterLeadsByRole(leads, currentUser).length}
                customersCount={customers.length}
                salesAmount={invoices.reduce((sum, i) => sum + (parseFloat(String(i.rawAmount ?? i.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)}
                opportunitiesCount={opportunities.length}
                isSalesExecutive={isRep}
              />

              {/* Row 2: Commercial Sales Pipeline by Stage */}
              <CommercialPipelineBar
                stagesData={[
                  {
                    name: 'Opportunity',
                    count: opportunities.length,
                    value: `AED ${Math.round(opportunities.reduce((s, o) => s + (parseFloat(String(o.rawAmount ?? o.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    prob: '30%',
                    wtd: `AED ${Math.round(opportunities.reduce((s, o) => s + (parseFloat(String(o.rawAmount ?? o.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0) * 0.3).toLocaleString()}`,
                    barColor: 'bg-[#00277F]'
                  },
                  {
                    name: 'Quotation',
                    count: quotations.length,
                    value: `AED ${Math.round(quotations.reduce((s, q) => s + (parseFloat(String(q.total ?? q.rawAmount ?? q.subtotal ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    prob: '60%',
                    wtd: `AED ${Math.round(quotations.reduce((s, q) => s + (parseFloat(String(q.total ?? q.rawAmount ?? q.subtotal ?? 0).replace(/[^0-9.]/g, '')) || 0), 0) * 0.6).toLocaleString()}`,
                    barColor: 'bg-[#00277F]'
                  },
                  {
                    name: 'Order',
                    count: orders.length,
                    value: `AED ${Math.round(orders.reduce((s, o) => s + (parseFloat(String(o.total ?? o.rawAmount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    prob: '80%',
                    wtd: `AED ${Math.round(orders.reduce((s, o) => s + (parseFloat(String(o.total ?? o.rawAmount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0) * 0.8).toLocaleString()}`,
                    barColor: 'bg-[#00277F]'
                  },
                  {
                    name: 'Invoice',
                    count: invoices.length,
                    value: `AED ${Math.round(invoices.reduce((s, i) => s + (parseFloat(String(i.rawAmount ?? i.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    prob: '95%',
                    wtd: `AED ${Math.round(invoices.reduce((s, i) => s + (parseFloat(String(i.rawAmount ?? i.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0) * 0.95).toLocaleString()}`,
                    barColor: 'bg-[#00277F]'
                  },
                  {
                    name: 'Receipt',
                    count: receipts.length,
                    value: `AED ${Math.round(receipts.reduce((s, r) => s + (parseFloat(String(r.rawAmount ?? r.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    prob: '100%',
                    wtd: `AED ${Math.round(receipts.reduce((s, r) => s + (parseFloat(String(r.rawAmount ?? r.amount ?? 0).replace(/[^0-9.]/g, '')) || 0), 0)).toLocaleString()}`,
                    barColor: 'bg-[#00277F]'
                  }
                ]}
                onViewFullPipeline={() => setActiveNav('Sales')}
              />

              {/* Row 3: Recent Leads (7 cols) + Pending Tasks (5 cols) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7">
                  <RecentLeads
                    leads={filterLeadsByRole(leads, currentUser)}
                    onViewAll={() => setActiveNav('Leads')}
                  />
                </div>
                <div className="lg:col-span-5">
                  <PendingTasks
                    tasks={filterTasksByRole(tasks, currentUser)}
                    onToggleTask={handleToggleTask}
                    onViewAll={() => setActiveNav('Tasks')}
                  />
                </div>
              </div>
            </>
          )}

          {/* Active Navigation: Employees / Users Directory View (Matching Reference Image 1 - Restricted to Admin/Manager) */}
          {(activeNav === 'Employees' || activeNav === 'Users') && !isRep && (
            <UsersDirectoryView />
          )}

          {/* Active Navigation: Leads View (Matching Reference Lead Workspace) */}
          {activeNav === 'Leads' && (
            <LeadManager
              leads={leads}
              setLeads={setLeads}
              employees={employees}
              customers={customers}
              setCustomers={setCustomers}
              opportunities={opportunities}
              setOpportunities={setOpportunities}
              initialViewMode="list"
            />
          )}

          {/* Active Navigation: Customers View (Matching Reference Customer & Contact Workspaces) */}
          {activeNav === 'Customers' && (
            <CustomerManager
              activeTab={customerSubTab}
              setActiveTab={setCustomerSubTab}
              employees={employees}
              customers={customers}
              setCustomers={setCustomers}
            />
          )}

          {/* Active Navigation: Tasks View (Matching Reference Enterprise Task Workspace) */}
          {activeNav === 'Tasks' && (
            <TaskManager
              employees={employees}
              customers={customers}
              leads={leads}
            />
          )}

          {/* Active Navigation: Sales View (Opportunities, Quotations, Sales Orders, Tax Invoices) */}
          {activeNav === 'Sales' && (
            <SalesView
              transactions={salesTransactions}
              setTransactions={setSalesTransactions}
              opportunities={opportunities}
              setOpportunities={setOpportunities}
              quotations={quotations}
              setQuotations={setQuotations}
              orders={orders}
              setOrders={setOrders}
              invoices={invoices}
              setInvoices={setInvoices}
              receipts={receipts}
              setReceipts={setReceipts}
              deliveryNotes={deliveryNotes}
              setDeliveryNotes={setDeliveryNotes}
              employees={employees}
              customers={customers}
              leads={leads}
              onOpenCreateModal={(type) => {
                setSalesCreateType(type || 'Opportunity');
                setIsCreateSalesModalOpen(true);
              }}
              activeSubTab={salesSubTab}
              setActiveSubTab={setSalesSubTab}
              navResetNonce={navResetNonce}
            />
          )}

          {/* Active Navigation: Targets View */}
          {activeNav === 'Targets' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-2xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Enterprise Sales Targets & Quota Allocations</h2>
                </div>
                <button
                  onClick={() => toast.info('Target configuration modal')}
                  className="px-3 py-1.5 bg-[#063056] text-white text-xs font-bold rounded-xl hover:bg-[#083E6E] transition"
                >
                  Adjust Quota
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { name: 'Commercial Sales Division', target: '$2,400,000', achieved: '$2,100,000', pct: 87.5 },
                  { name: 'Enterprise Key Accounts', target: '$1,200,000', achieved: '$1,280,000', pct: 106.6 },
                  { name: 'Government & Freezone Tenders', target: '$800,000', achieved: '$640,000', pct: 80.0 },
                  { name: 'SME Commercial Fleet', target: '$600,000', achieved: '$520,000', pct: 86.6 }
                ].map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{item.name}</span>
                      <span className="text-blue-700">{item.achieved} / {item.target} ({item.pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-linear-to-r from-blue-600 to-[#1D4ED8] h-full rounded-full"
                        style={{ width: `${Math.min(100, item.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Navigation: Reports View (Strictly restricted to Super Admin and Manager) */}
          {activeNav === 'Reports' && canReports && (
            <ReportManager onBack={() => setActiveNav('Dashboard')} />
          )}{/* Active Navigation: Notifications View */}
          {activeNav === 'Notifications' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">System Notifications & Audits (12 Live)</h2>
                </div>
                <button
                  onClick={() => toast.success('All alerts marked as read')}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Mark All Read
                </button>
              </div>

              <div className="space-y-3">
                {[
                  { title: 'Q4 Enterprise Deal Approved', desc: 'Al Futtaim Logistics contract cleared by executive legal team.', time: '12 min ago' },
                  { title: 'New Sales Lead Assigned', desc: 'Gulf Logistics commercial inquiry routed to Team 1 Alpha.', time: '28 min ago' },
                  { title: 'Quarterly Audit Completed', desc: 'SOC-2 security and database integrity compliance verified.', time: '1 hour ago' },
                  { title: 'New Customer Profile Created', desc: 'Al Noor Trading LLC commercial trading account verified.', time: '2 hours ago' }
                ].map((item, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-800">{item.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 font-medium">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Navigation: Settings View (Strictly restricted to Super Admin and Manager) */}
          {activeNav === 'Settings' && canSettings && (
            <SettingsView />
          )}

          {/* Active Navigation: Inventory Management View (Replaces old Purchase placeholder) */}
          {(activeNav === 'Inventory' || activeNav === 'Purchase') && (
            <InventoryView />
          )}

          {/* Active Navigation: Suppliers & Supplier Contacts */}
          {activeNav === 'Suppliers' && (
            <SupplierManager activeTab={supplierSubTab} setActiveTab={setSupplierSubTab} />
          )}
        </main>
      </div>

      {/* Dedicated Add Employee Modal with Full Profile, Credentials & Position */}
      <AddEmployeeModal
        isOpen={activeModal === 'add-employee'}
        onClose={() => setActiveModal(null)}
        onAddEmployee={handleAddNewEmployee}
      />

      {/* Dedicated Create Sales Document (Opportunity / Quotation / Order / Invoice) Modal */}
      <CreateSalesModal
        isOpen={isCreateSalesModalOpen}
        onClose={() => setIsCreateSalesModalOpen(false)}
        initialType={salesCreateType}
        onAddTransaction={(newTx) => {
          setSalesTransactions((prev) => [newTx, ...prev]);
        }}
        onAddOpportunity={(newOpp) => {
          setOpportunities((prev) => [newOpp, ...prev]);
          saveOpportunityToApi(newOpp)
            .then(() => window.dispatchEvent(new Event('alzaydan_sales_sync')))
            .catch(() => toast.error('Failed to save opportunity to database'));
        }}
        employees={employees}
        customers={customers}
      />

      {/* Modal Dialogs for Other Quick Actions */}
      {activeModal && activeModal !== 'add-employee' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-base text-slate-900">
                {activeModal === 'create-lead' && 'Create Commercial Lead'}
                {activeModal === 'add-customer' && 'Onboard New Customer'}
                {activeModal === 'create-task' && 'Create & Assign Task'}
              </h3>
              <button
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={
                activeModal === 'create-lead'
                  ? handleCreateLeadSubmit
                  : activeModal === 'add-customer'
                    ? handleAddCustomerSubmit
                    : handleCreateTaskSubmit
              }
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {activeModal === 'create-task' ? 'Task Description' : 'Full Name / Contact'}
                </label>
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="Enter details..."
                  required
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#063056] outline-none"
                />
              </div>

              {(activeModal === 'create-lead' || activeModal === 'add-customer') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company / Client Name
                  </label>
                  <input
                    type="text"
                    value={tempCompany}
                    onChange={(e) => setTempCompany(e.target.value)}
                    placeholder="e.g. Al Noor Trading LLC"
                    required
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#063056] outline-none"
                  />
                </div>
              )}

              {activeModal === 'create-task' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assign to Employee
                  </label>
                  <select
                    value={tempAssignee || employees[0]?.name || ''}
                    onChange={(e) => setTempAssignee(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#063056] outline-none cursor-pointer"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name} ({emp.position || emp.role} • {emp.department})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#063056] text-white hover:bg-[#083E6E] shadow-sm transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Submit</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
