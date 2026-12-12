import React from 'react';
import {
  KeyRound,
  FileText,
  ThumbsUp,
  ReceiptText,
  BadgeDollarSign,
  Truck
} from 'lucide-react';

import OpportunityView from './OpportunityView';
import CommercialOfferView from './CommercialOfferView';
import SalesOrderView from './SalesOrderView';
import TaxInvoiceView from './TaxInvoiceView';
import ReceiptView from './ReceiptView';
import DeliveryNoteView from './DeliveryNoteView';
import { MobileSalesBottomNav } from '../../../components/mobile/MobileListPrimitives';

export default function SalesView({
  transactions = [],
  _setTransactions = () => {},
  opportunities = [],
  setOpportunities = () => {},
  quotations = [],
  setQuotations = null,
  orders = [],
  setOrders = null,
  invoices = [],
  setInvoices = null,
  receipts = [],
  setReceipts = null,
  deliveryNotes = [],
  setDeliveryNotes = null,
  employees = [],
  customers = [],
  leads = [],
  activeSubTab = 'Opportunity',
  setActiveSubTab,
  navResetNonce = 0
}) {
  const [localResetNonce, setLocalResetNonce] = React.useState(0);
  const [childViewMode, setChildViewMode] = React.useState('list');
  const resetKey = navResetNonce + localResetNonce;
  // Tax invoice to copy into a new delivery note ("Create Delivery Note" on an invoice).
  const [deliveryFromInvoice, setDeliveryFromInvoice] = React.useState(null);

  const handleCreateDeliveryNoteFromInvoice = (invoice) => {
    setDeliveryFromInvoice(invoice);
    setActiveSubTab('Delivery Note');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  React.useEffect(() => {
    setChildViewMode('list');
  }, [activeSubTab, resetKey]);

  const countOpp = opportunities.length;
  const countCommercialOffers = quotations.length;
  const countSalesOrders = orders.length;
  const countTaxInvoices = invoices.length;
  const countReceipts = receipts.length;
  const countDeliveryNotes = deliveryNotes.length;

  const salesTabs = [
    { id: 'Opportunity', label: 'Opportunity', count: countOpp, icon: KeyRound },
    { id: 'Quotation', label: 'Quotation', count: countCommercialOffers, icon: FileText },
    { id: 'Sales Order', label: 'Sales Order', count: countSalesOrders, icon: ThumbsUp },
    { id: 'Tax Invoice', label: 'Tax Invoice', count: countTaxInvoices, icon: ReceiptText },
    { id: 'Delivery Note', label: 'Delivery Note', count: countDeliveryNotes, icon: Truck },
    { id: 'Receipt', label: 'Receipt', count: countReceipts, icon: BadgeDollarSign }
  ];

  const handleSelectSalesTab = (tabId) => {
    setActiveSubTab(tabId);
    setLocalResetNonce((n) => n + 1);
    setChildViewMode('list');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className={`space-y-4 ${childViewMode === 'list' ? 'pb-20 md:pb-0' : ''}`}>
      {/* ============================================================== */}
      {/* TOP COMMERCIAL SUB-NAV RIBBON (Desktop & Tablet Only)          */}
      {/* ============================================================== */}
      <div className="hidden md:flex bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-2xs items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {salesTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              activeSubTab === tab.id ||
              (tab.id === 'Quotation' && (activeSubTab === 'Commercial Offers' || activeSubTab === 'Quotation' || activeSubTab === 'Quotations')) ||
              (tab.id === 'Sales Order' && (activeSubTab === 'Sales Order' || activeSubTab === 'Order')) ||
              (tab.id === 'Tax Invoice' && (activeSubTab === 'Tax Invoice' || activeSubTab === 'Invoice')) ||
              (tab.id === 'Delivery Note' && activeSubTab === 'Delivery Notes');

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSalesTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#011635] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    isActive
                      ? 'bg-white/20 text-white font-mono'
                      : 'bg-slate-100 text-slate-600 font-mono'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-400 font-medium hidden md:block shrink-0">
          Commercial Operations &bull; Al Zaydan FZE
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. OPPORTUNITY UI (Matching Reference Image 1 Exactly)        */}
      {/* ============================================================== */}
      {activeSubTab === 'Opportunity' && (
        <OpportunityView
          employees={employees}
          customers={customers}
          leads={leads}
          opportunities={opportunities}
          setOpportunities={setOpportunities}
          resetKey={resetKey}
          onViewModeChange={setChildViewMode}
        />
      )}

      {/* ============================================================== */}
      {/* 2. QUOTATION UI (Matching Reference Image 2 & 3 Exactly)       */}
      {/* ============================================================== */}
      {(activeSubTab === 'Commercial Offers' || activeSubTab === 'Quotation' || activeSubTab === 'Quotations') && (
        <CommercialOfferView
          employees={employees}
          customers={customers}
          opportunities={opportunities}
          leads={leads}
          quotations={quotations}
          setQuotations={setQuotations}
          onNavigateOpportunity={() => setActiveSubTab('Opportunity')}
          resetKey={resetKey}
          onViewModeChange={setChildViewMode}
        />
      )}

      {/* ============================================================== */}
      {/* 3. SALES ORDER UI (Matching Reference Image 3 Exactly)         */}
      {/* ============================================================== */}
      {(activeSubTab === 'Sales Order' || activeSubTab === 'Order') && (
        <SalesOrderView
          employees={employees}
          customers={customers}
          opportunities={opportunities}
          quotations={quotations}
          leads={leads}
          orders={orders}
          setOrders={setOrders}
          resetKey={resetKey}
          onViewModeChange={setChildViewMode}
        />
      )}

      {/* ============================================================== */}
      {/* 4. TAX INVOICE UI (Matching Reference Image 1 Exactly)         */}
      {/* ============================================================== */}
      {(activeSubTab === 'Tax Invoice' || activeSubTab === 'Invoice') && (
        <TaxInvoiceView
          employees={employees}
          customers={customers}
          opportunities={opportunities}
          quotations={quotations}
          orders={orders}
          invoices={invoices}
          setInvoices={setInvoices}
          resetKey={resetKey}
          onViewModeChange={setChildViewMode}
          onCreateDeliveryNote={handleCreateDeliveryNoteFromInvoice}
        />
      )}

      {/* ============================================================== */}
      {/* 5. RECEIPT UI (Matching Reference Image 2 Exactly)             */}
      {/* ============================================================== */}
      {activeSubTab === 'Receipt' && (
        <ReceiptView
          employees={employees}
          customers={customers}
          opportunities={opportunities}
          quotations={quotations}
          orders={orders}
          invoices={invoices}
          receipts={receipts}
          setReceipts={setReceipts}
          resetKey={resetKey}
          onViewModeChange={setChildViewMode}
        />
      )}

      {/* ============================================================== */}
      {/* 6. DELIVERY NOTE UI                                            */}
      {/* ============================================================== */}
      {(activeSubTab === 'Delivery Note' || activeSubTab === 'Delivery Notes') && (
        <DeliveryNoteView
          key={`dn-${resetKey}`}
          employees={employees}
          customers={customers}
          orders={orders}
          invoices={invoices}
          deliveryNotes={deliveryNotes}
          setDeliveryNotes={setDeliveryNotes}
          prefillInvoice={deliveryFromInvoice}
          onPrefillUsed={() => setDeliveryFromInvoice(null)}
          onViewModeChange={setChildViewMode}
        />
      )}

      {/* Mobile-Only Sticky Bottom Sales Pipeline Navigation Bar */}
      {childViewMode === 'list' && (
        <MobileSalesBottomNav
          tabs={salesTabs}
          activeSubTab={activeSubTab}
          onSelectTab={handleSelectSalesTab}
        />
      )}
    </div>
  );
}
