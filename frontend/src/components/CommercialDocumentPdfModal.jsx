import React, { useState } from 'react';
import { Printer, Download, X, ZoomIn, ZoomOut, FileText } from 'lucide-react';
import { AlZaydanCrest } from './AlZaydanLogo';
import { getCompanyProfile } from '../utils/systemSettings';
import useCompanyProfile from '../utils/useCompanyProfile';

/**
 * Converts numeric AED amount to proper English words format
 * Example: 1374.82 -> "One Thousand Three Hundred Seventy Four Dirhams and Eighty Two Fils Only"
 */
export function numberToAEDWords(amount) {
  const num = Math.round(Number(amount || 0) * 100) / 100;
  if (isNaN(num) || num === 0) return 'Zero Dirhams Only';

  const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const scales = ['', 'Thousand', 'Million', 'Billion'];

  function convertGroup(n) {
    let group = '';
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (h > 0) {
      group += units[h] + ' Hundred';
      if (rem > 0) group += ' ';
    }
    if (rem >= 10 && rem < 20) {
      group += teens[rem - 10];
    } else {
      const t = Math.floor(rem / 10);
      const u = rem % 10;
      if (t > 0) {
        group += tens[t];
        if (u > 0) group += ' ' + units[u];
      } else if (u > 0) {
        group += units[u];
      }
    }
    return group;
  }

  const dirhams = Math.floor(num);
  const fils = Math.round((num - dirhams) * 100);

  let dirhamWords = '';
  if (dirhams === 0) {
    dirhamWords = 'Zero';
  } else {
    let temp = dirhams;
    let scaleIdx = 0;
    const parts = [];
    while (temp > 0) {
      const groupVal = temp % 1000;
      if (groupVal > 0) {
        const str = convertGroup(groupVal) + (scales[scaleIdx] ? ' ' + scales[scaleIdx] : '');
        parts.unshift(str);
      }
      temp = Math.floor(temp / 1000);
      scaleIdx++;
    }
    dirhamWords = parts.join(' ');
  }

  let result = `${dirhamWords.trim()} Dirham${dirhams === 1 ? '' : 's'}`;
  if (fils > 0) {
    let filsWords = convertGroup(fils);
    result += ` and ${filsWords.trim()} Fils`;
  }
  result += ' Only';
  return result;
}


// Placeholder / demo values that must never be printed as real customer data.
const PLACEHOLDER_VALUES = new Set([
  'mr. shemeem',
  'mr shemeem',
  'shemeem',
  'general representative',
  'procurement department',
  'procurement in-charge',
  '+971 50 123 4567',
  '+971501234567',
  'n/a',
  '-',
  '—'
]);

export function cleanField(value) {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (!str) return '';
  if (PLACEHOLDER_VALUES.has(str.toLowerCase())) return '';
  return str;
}

function toAmount(value) {
  if (value === null || value === undefined || value === '') return NaN;
  if (typeof value === 'number') return value;
  const n = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Single source of truth for document totals.
 * Base (pre-VAT) amount priority: explicit subtotal -> sum of line items -> rawAmount/amount.
 * rawAmount/amount on invoices is the VAT-inclusive grand total, so it is only used
 * as a last resort when there is neither a subtotal nor line items.
 */
export function computeDocumentFinancials(data = {}) {
  const products = Array.isArray(data.products) ? data.products : [];
  const lineSum = products.reduce((sum, p) => {
    const q = parseFloat(p?.quantity) || 1;
    const pr = toAmount(p?.price) || 0;
    const t = toAmount(p?.total);
    return sum + (Number.isFinite(t) ? t : q * pr);
  }, 0);

  const explicitSub = toAmount(data.subtotal);
  let gross;
  if (Number.isFinite(explicitSub) && explicitSub > 0) gross = explicitSub;
  else if (lineSum > 0) gross = lineSum;
  else gross = toAmount(data.rawAmount ?? data.amount ?? data.total) || 0;

  const disc = toAmount(data.discount) || 0;
  const netAmt = round2(Math.max(0, gross - disc));
  // A document keeps the VAT rate it was issued with; documents without one use Settings.
  const settingsRate = getCompanyProfile().vatRate;
  const vatRate = parseFloat(data.vatRate ?? settingsRate);
  const safeRate = Number.isFinite(vatRate) ? vatRate : settingsRate;
  const isWithVat = data.vatType === undefined || data.vatType === null || data.vatType === '' || data.vatType === 'With VAT';
  const vatAmt = isWithVat ? round2((netAmt * safeRate) / 100) : 0;
  const adj = toAmount(data.adjustment) || 0;
  const totalAmt = round2(netAmt + vatAmt + adj);
  return { gross: round2(gross), disc, netAmt, vatRate: safeRate, vatAmt, adj, totalAmt };
}

/**
 * CommercialDocumentPdfModal - Official A4 Fullscreen PDF Document Viewer
 * Exactly matches Reference Image 2:
 * - PDF Canvas Background (#525659) with native PDF reader top toolbar (Print, Download, Zoom, Close)
 * - Official Al Zaydan Corporate Colors: Deep Navy (#011635) and Corporate Blue (#16477A)
 * - Authentic 210mm A4 proportion sheet with realistic paper shadow
 * - Top Left: Official Al Zaydan Logo & Registered Address
 * - Top Center: QUOTATION / DOCUMENT TITLE in Deep Navy
 * - Top Right: Company Tel, Mobile, Email, Website, TRN
 * - 2-Column Section: | To and | Document Details with Al Zaydan Corporate Blue vertical accent bar
 * - Full Items Table: #011635 Deep Navy Header (SL, Code, Item Description, UoM, Brand, Qty, Price, Total)
 * - Financial Summary: Total, VAT (rate), Grand Total in the Settings currency
 * - Company name, address, TRN, trade license, phone, email, website, currency
 *   and default VAT rate all come from Settings (useCompanyProfile)
 * - Amount in Words in Corporate Blue (#16477A)
 * - Signatory: For AL ZAYDAN INTERNATIONAL FZE
 * - Page 1 of 1
 */
export default function CommercialDocumentPdfModal({
  isOpen,
  onClose,
  docType = 'QUOTATION', // 'QUOTATION' | 'OPPORTUNITY' | 'TAX INVOICE'
  data = null
}) {
  const [zoomLevel, setZoomLevel] = useState(100);
  const company = useCompanyProfile();

  if (!isOpen || !data) return null;

  const isInvoice =
    docType === 'TAX INVOICE' ||
    docType === 'TAX_INVOICE' ||
    docType === 'INVOICE' ||
    Boolean(data.invoiceNo || data.invoiceNumber);

  // Financial values: computed once from the pre-VAT base so line items,
  // totals, VAT, grand total and amount-in-words always agree.
  const { gross, netAmt, disc, vatRate, vatAmt, adj, totalAmt } = computeDocumentFinancials(data);

  // Extract reference number & filename
  const isDelivery = docType === 'DELIVERY NOTE' || docType === 'DELIVERY_NOTE';

  const docNumber =
    (isDelivery ? data.deliveryNumber || data.number : '') ||
    data.receiptNo ||
    data.invoiceNo ||
    data.invoiceNumber ||
    data.orderNo ||
    data.orderNumber ||
    data.quotationNumber ||
    data.quotationNo ||
    data.code ||
    data.opportunityNumber ||
    'DRAFT';

  // Dates & representative
  const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
  const docDate = data.orderDate || data.invoiceDate || data.date || data.quotationDate || data.opportunityDate || data.oppDate || todayStr;
  const preparedBy = data.owner || data.opportunityOwner || data.preparedBy || 'Super Admin';

  const pdfFileName = `${docNumber}_${String(docDate).replace(/[^0-9]/g, '')}.pdf`;

  // Customer details: only real values entered on the document / customer record.
  // Known placeholder values are ignored, and empty fields are hidden on the PDF.
  const customerName = cleanField(data.customer || data.customerName) || '—';
  const customerLocation = cleanField(
    data.customerAddress || data.location || data.address || (isInvoice ? '' : data.paymentLocation)
  );
  const customerCity = cleanField(data.customerLocation);
  const customerEmail = cleanField(data.customerEmail);
  const customFields = (Array.isArray(data.customFields) ? data.customFields : []).filter(
    (f) => cleanField(f?.label) && cleanField(f?.value)
  );
  const dueDate = cleanField(data.invoiceDueDate || (isInvoice ? data.nextFollowup : ''));
  const lpoNumber = cleanField(data.lpoNumber);
  const lpoDate = cleanField(data.lpoDate);
  const invoiceType = cleanField(data.invoiceType);
  const notes = cleanField(data.description);
  const discountLabel =
    data.discountType === '%' && toAmount(data.discountValue) > 0 ? `Discount (${toAmount(data.discountValue)}%)` : 'Discount';
  const customerTrn = cleanField(data.customerTrn || data.trn);
  const contactPerson = cleanField(data.attention || data.contactPerson || data.primaryContact || data.pointOfContact);
  const contactMobile = cleanField(data.mobile || data.contactMobile || data.businessMobile || data.contactPhone || data.phone);
  const refNumber = data.referenceNumber || data.opportunityOrder || data.orderNo || data.quotationNumber || '—';
  const paymentLocation = cleanField(data.paymentLocation);
  const paymentStatus = data.status || 'Pending';
  const rawAdv = toAmount(data.rawPaid ?? data.advancePaid ?? data.paid) || 0;
  const storedBal = toAmount(data.rawBalance ?? data.balance);
  const rawBal = Number.isFinite(storedBal) ? Math.max(0, storedBal) : Math.max(0, round2(totalAmt - rawAdv));
  const amountPaid = `${company.currency} ${rawAdv.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const balanceDue = `${company.currency} ${rawBal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Line items list
  const productsList =
    data.products && Array.isArray(data.products) && data.products.length > 0
      ? data.products
      : [
          {
            id: 1,
            itemName: data.name || data.opportunity || data.description || 'Commercial Supply',
            description: data.name || data.opportunity ? data.description || '' : '',
            itemCode: '',
            brand: '',
            uom: 'Pcs',
            quantity: 1,
            price: gross,
            total: gross
          }
        ];

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(140, prev + 10));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(70, prev - 10));
  const handleResetZoom = () => setZoomLevel(100);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#323639] flex flex-col overflow-hidden animate-in fade-in duration-150">
      {/* Dynamic CSS Print Media Rule strictly isolating the A4 page for 1:1 true print */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #alzaydan-printable-doc, #alzaydan-printable-doc * {
            visibility: visible !important;
          }
          #alzaydan-printable-doc {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 12mm 15mm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            transform: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          @page {
            size: A4 portrait;
            margin: 8mm;
          }
        }
      `}</style>

      {/* TOP PDF VIEWER TOOLBAR (Authentic Chrome PDF Reader Top Bar matching Image 2) */}
      <header className="h-12 bg-[#2a2d30] border-b border-[#1f2124] text-white flex items-center justify-between px-3 sm:px-6 shrink-0 select-none print:hidden z-10 shadow-md">
        {/* Left: Document Name */}
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-slate-300 shrink-0" />
          <span className="text-xs font-mono text-slate-200 truncate max-w-[200px] sm:max-w-xs font-medium">
            {pdfFileName}
          </span>
        </div>

        {/* Center: Page indicator & Zoom Controls (like native PDF viewer) */}
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-[#3c4043] text-slate-200">
            1 / 1
          </span>

          <span className="h-4 w-px bg-slate-600 mx-1 hidden sm:block" />

          <div className="hidden sm:flex items-center gap-1 bg-[#3c4043] rounded-md px-1 py-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 hover:text-white hover:bg-slate-600 rounded transition cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              className="text-[11px] font-mono px-1.5 hover:text-white font-medium"
              title="Reset Zoom"
            >
              {zoomLevel}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 hover:text-white hover:bg-slate-600 rounded transition cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Green Print Button, Download Icon, Close X Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-1.5 rounded-md bg-[#107c41] hover:bg-[#0e6b37] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-sm active:scale-95"
            title="Print or Save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-[#3c4043] rounded-md transition cursor-pointer"
            title="Download PDF"
          >
            <Download className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-slate-600 mx-0.5" />

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-[#3c4043] rounded-md transition cursor-pointer"
            title="Close PDF Viewer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* PDF CANVAS (Dark grey viewer canvas holding the A4 paper sheet) */}
      <main className="flex-1 overflow-y-auto overflow-x-auto bg-[#525659] p-4 sm:p-10 flex justify-center items-start print:p-0 print:bg-white print:overflow-visible">
        {/* A4 PAPER SHEET (Exact 210mm proportions, crisp typography, official Al Zaydan colors) */}
        <article
          id="alzaydan-printable-doc"
          style={{
            transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : 'none',
            transformOrigin: 'top center',
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact'
          }}
          className="w-full max-w-[210mm] min-h-[297mm] bg-white p-8 sm:p-14 shadow-[0_0_25px_rgba(0,0,0,0.45)] text-slate-800 flex flex-col justify-between print:shadow-none print:p-0 print:m-0 print:max-w-none print:w-full print:rounded-none shrink-0"
        >
          {/* Top Half of A4 Page */}
          <div className="space-y-6">
            {/* 1. TOP HEADER: Logo & Address (Left), Title (Center), Contact Info (Right) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 items-start gap-4 pb-5 border-b border-slate-200">
              {/* Left: Official Vector Crest + Company Typography */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <AlZaydanCrest className="w-10 h-10 shrink-0" twoTone={true} />
                  <div>
                    <div className="text-base font-black tracking-tight text-[#011635] leading-none">
                      AL ZAYDAN
                    </div>
                    <div className="text-[8.5px] font-bold tracking-[0.2em] text-[#16477A] mt-0.5 leading-none">
                      INTERNATIONAL FZE
                    </div>
                  </div>
                </div>
                <div className="text-[9.5px] text-slate-600 leading-tight space-y-0.5 pt-0.5">
                  <p className="font-bold text-slate-800 uppercase">{company.name}</p>
                  {company.address && <p>{company.address}</p>}
                </div>
              </div>

              {/* Center: Title in Al Zaydan Deep Navy (#011635) */}
              <div className="text-center pt-1">
                <h1 className="text-xl sm:text-2xl font-black text-[#011635] tracking-widest uppercase">
                  {isInvoice ? 'TAX INVOICE' : docType}
                </h1>
                {isInvoice && company.trnFormatted && (
                  <div className="text-[10px] text-slate-500 font-bold tracking-wider mt-0.5">
                    TRN: {company.trnFormatted}
                  </div>
                )}
              </div>

              {/* Right: Contact Details */}
              <div className="text-left sm:text-right text-[10px] text-slate-700 space-y-0.5">
                {company.phone && (
                  <div>
                    <span className="font-semibold text-slate-500">Tel : </span>
                    <span className="font-mono text-slate-900 font-medium">{company.phone}</span>
                  </div>
                )}
                {company.email && (
                  <div>
                    <span className="font-semibold text-slate-500">Email : </span>
                    <span className="text-[#16477A] font-semibold">{company.email}</span>
                  </div>
                )}
                {company.website && (
                  <div>
                    <span className="font-semibold text-slate-500">Website : </span>
                    <span className="text-[#16477A] font-semibold">{company.website}</span>
                  </div>
                )}
                {company.trnFormatted && (
                  <div>
                    <span className="font-semibold text-slate-500">TRN : </span>
                    <span className="font-mono font-bold text-slate-900">{company.trnFormatted}</span>
                  </div>
                )}
                {company.tradeLicense && (
                  <div>
                    <span className="font-semibold text-slate-500">Trade License No. : </span>
                    <span className="font-mono font-bold text-slate-900">{company.tradeLicense}</span>
                  </div>
                )}
              </div>
            </div>

            {isDelivery ? (
              <DeliveryNoteBody data={data} />
            ) : (
            <>
            {/* 2. SECTION: | To / Bill To and | Document Details with Al Zaydan Corporate Blue Bar (#16477A) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-2 text-xs">
              {/* Left Column: To / Bill To */}
              <div>
                <div className="border-l-[3.5px] border-[#16477A] pl-2 text-xs font-bold text-[#16477A] uppercase tracking-wide">
                  {isInvoice ? 'Bill To (Customer)' : 'To'}
                </div>
                <div className="mt-2 text-xs font-bold text-slate-900 uppercase">
                  {customerName}
                </div>
                {customerLocation && (
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {customerLocation}
                  </div>
                )}
                {customerCity && !String(customerLocation || '').toLowerCase().includes(customerCity.toLowerCase()) && (
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {customerCity}, UAE
                  </div>
                )}
                {customerTrn && (
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    <span className="text-slate-500 font-medium">TRN : </span>
                    <span className="font-mono text-slate-900">{customerTrn}</span>
                  </div>
                )}
                {contactPerson && (
                  <div className="text-[11px] text-slate-700 mt-2">
                    <span className="text-slate-500 font-medium">{isInvoice ? 'Attention : ' : 'Attn : '}</span>
                    <span className="font-semibold text-slate-900">{contactPerson}</span>
                  </div>
                )}
                {contactMobile && (
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    <span className="text-slate-500 font-medium">Mobile : </span>
                    <span className="font-mono text-slate-900">{contactMobile}</span>
                  </div>
                )}
                {customerEmail && (
                  <div className="text-[11px] text-slate-700 mt-0.5">
                    <span className="text-slate-500 font-medium">Email : </span>
                    <span className="text-slate-900">{customerEmail}</span>
                  </div>
                )}
                {customFields.map((f, i) => (
                  <div key={`cf-${i}`} className="text-[11px] text-slate-700 mt-0.5">
                    <span className="text-slate-500 font-medium">{cleanField(f.label)} : </span>
                    <span className="text-slate-900">{cleanField(f.value)}</span>
                  </div>
                ))}
              </div>

              {/* Right Column: Document Details */}
              <div>
                <div className="border-l-[3.5px] border-[#16477A] pl-2 text-xs font-bold text-[#16477A] uppercase tracking-wide">
                  {isInvoice ? 'Invoice Details' : 'Document Details'}
                </div>
                <div className="mt-2 space-y-1.5 text-[11px] text-slate-700">
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">{isInvoice ? 'Invoice No :' : 'Number :'}</span>
                    <span className="font-bold font-mono text-slate-900">{docNumber}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">{isInvoice ? 'Invoice Date :' : 'Date :'}</span>
                    <span className="font-bold text-slate-900">{docDate}</span>
                  </div>
                  {dueDate && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">Due Date :</span>
                      <span className="font-bold text-slate-900">{dueDate}</span>
                    </div>
                  )}
                  {isInvoice && paymentLocation && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">Place of Supply :</span>
                      <span className="font-bold text-slate-900">{paymentLocation}</span>
                    </div>
                  )}
                  {isInvoice && invoiceType && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">Invoice Type :</span>
                      <span className="font-bold text-slate-900">{invoiceType}</span>
                    </div>
                  )}
                  {refNumber && refNumber !== '—' && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">{isInvoice ? 'Ref / Order :' : 'Ref Order :'}</span>
                      <span className="font-bold font-mono text-blue-700">{refNumber}</span>
                    </div>
                  )}
                  {lpoNumber && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">LPO No :</span>
                      <span className="font-bold font-mono text-slate-900">{lpoNumber}</span>
                    </div>
                  )}
                  {lpoDate && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">LPO Date :</span>
                      <span className="font-bold text-slate-900">{lpoDate}</span>
                    </div>
                  )}
                  {isInvoice && (
                    <div className="flex">
                      <span className="w-28 text-slate-500 font-medium">Status :</span>
                      <span className={`font-bold ${paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {paymentStatus}
                      </span>
                    </div>
                  )}
                  {isInvoice && (
                    <>
                      <div className="flex">
                        <span className="w-28 text-slate-500 font-medium">Advance Paid :</span>
                        <span className="font-bold font-mono text-emerald-700">{amountPaid}</span>
                      </div>
                      <div className="flex">
                        <span className="w-28 text-slate-500 font-medium">Due Amount :</span>
                        <span className="font-bold font-mono text-rose-700">{balanceDue}</span>
                      </div>
                    </>
                  )}
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">Prepared By :</span>
                    <span className="font-bold text-slate-900">{preparedBy}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 text-slate-500 font-medium">No. of Pages :</span>
                    <span className="text-slate-900 font-medium">1</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. ITEMS TABLE: Al Zaydan Deep Navy (#011635) Header matching website theme */}
            <div className="mt-2 border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#011635] text-white font-bold text-[11px]">
                    <th className="py-2.5 px-3 text-center w-12 border-r border-[#0a274e]">SL</th>
                    <th className="py-2.5 px-3 w-40 border-r border-[#0a274e]">Code</th>
                    <th className="py-2.5 px-3 border-r border-[#0a274e]">Item Description</th>
                    <th className="py-2.5 px-3 text-center w-14 border-r border-[#0a274e]">UoM</th>
                    <th className="py-2.5 px-3 w-24 border-r border-[#0a274e]">Brand</th>
                    <th className="py-2.5 px-3 text-center w-14 border-r border-[#0a274e]">Qty</th>
                    <th className="py-2.5 px-3 text-right w-24 border-r border-[#0a274e]">Price</th>
                    <th className="py-2.5 px-3 text-right w-24">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[11px]">
                  {productsList.map((p, idx) => {
                    const q = parseFloat(p.quantity) || 1;
                    const pr = parseFloat(String(p.price || '0').replace(/[^0-9.]/g, '')) || 0;
                    const lineTotal = parseFloat(p.total) || (q * pr);
                    return (
                      <tr key={p.id || idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 text-center font-bold text-slate-800 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 border-r border-slate-200 text-[10px]">
                          {p.itemCode || '—'}
                        </td>
                        <td className="py-3 px-3 border-r border-slate-200">
                          {(() => {
                            const itemImages = (
                              Array.isArray(p.images) && p.images.filter(Boolean).length > 0
                                ? p.images.filter(Boolean)
                                : [p.image || (idx === 0 && (data.productImage1 || data.productImages?.[0]))].filter(Boolean)
                            ).slice(0, 2);
                            return (
                              <div className="flex items-center gap-2.5">
                                {itemImages.length > 0 && (
                                  <div className="flex gap-1.5 shrink-0">
                                    {itemImages.map((src, i) => (
                                      <div
                                        key={i}
                                        className="w-14 h-14 rounded border border-slate-200 bg-white p-0.5 overflow-hidden flex items-center justify-center"
                                      >
                                        <img
                                          src={src}
                                          alt={`${p.itemName || 'Item'} ${i + 1}`}
                                          className="max-w-full max-h-full object-contain"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold text-slate-900 uppercase">{p.itemName || 'Item'}</div>
                                  {p.description && (
                                    <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                      {p.description}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-3 text-center text-slate-700 border-r border-slate-200">
                          {p.uom || 'Pcs'}
                        </td>
                        <td className="py-3 px-3 text-slate-700 border-r border-slate-200">
                          {p.brand || '—'}
                        </td>
                        <td className="py-3 px-3 text-center font-bold text-slate-800 border-r border-slate-200">
                          {q}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-800 border-r border-slate-200">
                          {pr.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {lineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* 4. FINANCIAL SUMMARY BLOCK: Combined with Product Photos inside Table (Image 2) */}
              <div className="border-t border-slate-200 bg-white">
                <div className="flex flex-col sm:flex-row justify-between items-stretch">
                  {/* Left Side inside Table: Attached Product Images (Showing Both Uploaded Images) */}
                  <div className="p-3 flex-1 border-b sm:border-b-0 sm:border-r border-slate-200 bg-slate-50/40 flex flex-col justify-center">
                    {(data.productImage1 || data.productImage2 || (data.productImages && data.productImages.length > 0)) ? (
                      <div>
                        <div className="font-bold text-slate-800 text-[10.5px] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#16477A]"></span>
                          <span>Product:</span>
                        </div>
                        <div className="flex items-center gap-3">
                          {(data.productImage1 || data.productImages?.[0]) && (
                            <div className="w-24 h-20 rounded-md border border-slate-200 bg-white p-1 overflow-hidden flex items-center justify-center shadow-2xs">
                              <img
                                src={data.productImage1 || data.productImages?.[0]}
                                alt="Product 1"
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          )}
                          {(data.productImage2 || data.productImages?.[1]) && (
                            <div className="w-24 h-20 rounded-md border border-slate-200 bg-white p-1 overflow-hidden flex items-center justify-center shadow-2xs">
                              <img
                                src={data.productImage2 || data.productImages?.[1]}
                                alt="Product 2"
                                className="max-w-full max-h-full object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ) : isInvoice && notes && Array.isArray(data.products) && data.products.length > 0 ? (
                      <div className="text-[10.5px] text-slate-700 leading-relaxed">
                        <div className="font-bold text-slate-800 uppercase tracking-wider mb-1">Notes</div>
                        <div className="whitespace-pre-line">{notes}</div>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400 italic">
                        Commercial goods supplied and verified as per approved order specification.
                      </div>
                    )}
                  </div>

                  {/* Right Side inside Table: Totals & Calculations */}
                  <div className="w-full sm:w-80 divide-y divide-slate-100 text-xs shrink-0">
                    <div className="flex justify-between py-2 px-4 text-slate-700">
                      <span className="font-bold">Total (excl. VAT)</span>
                      <span className="font-mono font-bold">
                        {gross.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    {disc > 0 && (
                      <div className="flex justify-between py-2 px-4 text-emerald-600">
                        <span className="font-bold">{discountLabel}</span>
                        <span className="font-mono font-bold">
                          - {disc.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    {vatAmt > 0 && (
                    <div className="flex justify-between py-2 px-4 text-slate-700">
                      <span className="font-bold">VAT ({vatRate}%)</span>
                      <span className="font-mono font-bold">
                        {vatAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    )}
                    {adj !== 0 && (
                      <div className="flex justify-between py-2 px-4 text-slate-700">
                        <span className="font-bold">Adjustment</span>
                        <span className="font-mono font-bold">
                          {adj.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between py-2.5 px-4 bg-slate-50 border-t border-slate-300">
                      <span className="font-black text-[#011635]">Grand Total in {company.currency}</span>
                      <span className="font-mono font-black text-[#16477A] text-sm">
                        {totalAmt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. AMOUNT IN WORDS in Al Zaydan Corporate Blue */}
            <div className="mt-8 pt-4 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500">Amount in words</div>
              <div className="text-xs font-bold text-[#16477A] mt-1 leading-relaxed">
                {numberToAEDWords(totalAmt)}
              </div>
            </div>
            </>
            )}
          </div>

          {/* Bottom Half of A4 Page: Signatory Section & Page Number Footer */}
          <div className="pt-12 mt-auto">
            <div className="flex justify-between items-end text-xs">
              <div className="space-y-1">
                <div className="font-bold text-slate-900 uppercase">
                  For {company.name}
                </div>
                <div className="text-[#011635] font-bold pt-12">
                  {preparedBy}
                </div>
                <div className="text-[10.5px] text-slate-400">
                  Authorized Signatory
                </div>
              </div>

              {isDelivery && (
                <div className="space-y-1 text-right">
                  <div className="font-bold text-slate-900 uppercase">Received in good condition</div>
                  <div className="text-[#011635] font-bold pt-12">
                    {cleanField(data.receivedBy) || '\u00A0'}
                  </div>
                  <div className="text-[10.5px] text-slate-400">Name, Signature &amp; Stamp</div>
                </div>
              )}

              <div className={`text-right text-[11px] text-slate-400 ${isDelivery ? 'hidden' : ''}`}>
                Page 1 of 1
              </div>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
}

/**
 * Delivery Note body: delivery details and an item / quantity table.
 * A delivery note carries no prices, VAT or totals.
 */
function DeliveryNoteBody({ data }) {
  const items = (Array.isArray(data.items) && data.items.length > 0
    ? data.items
    : Array.isArray(data.products) ? data.products : []
  ).map((it) => ({
    name: cleanField(it.name || it.itemName) || 'Item',
    description: cleanField(it.description),
    code: cleanField(it.itemCode || it.code),
    unit: cleanField(it.unit || it.uom) || 'Nos',
    qty: it.qty ?? it.quantity ?? 1
  }));

  const leftRows = [
    ['Customer', cleanField(data.customer || data.customerName) || '—'],
    ['Delivery Location', cleanField(data.location)],
    ['Contact Number', cleanField(data.contactNumber)],
    ['Received By', cleanField(data.receivedBy)]
  ].filter(([, v]) => v);

  const rightRows = [
    ['Delivery No.', cleanField(data.number || data.deliveryNumber)],
    ['Date', cleanField(data.date)],
    ['Type', cleanField(data.type)],
    ['Sales Order', cleanField(data.order)],
    ['Tax Invoice', cleanField(data.invoice)],
    ['LPO No.', cleanField(data.lpo || data.lpoNumber)],
    ['LPO Date', cleanField(data.lpoDate)],
    ['Reference', cleanField(data.reference)],
    ['Store', cleanField(data.store)],
    ['Gate Pass No.', cleanField(data.gatePassNo)],
    ['Vehicle No.', cleanField(data.vehicleNo)],
    ['Driver', cleanField(data.driverName)]
  ].filter(([, v]) => v);

  const remarks = cleanField(data.remarks);

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 py-2 text-xs">
        <div>
          <div className="border-l-[3.5px] border-[#16477A] pl-2 text-xs font-bold text-[#16477A] uppercase tracking-wide">
            Deliver To
          </div>
          <div className="mt-2 space-y-1">
            {leftRows.map(([label, value]) => (
              <div key={label} className="text-[11px]">
                <span className="text-slate-500 font-medium">{label} : </span>
                <span className="text-slate-900 font-semibold">{value}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="border-l-[3.5px] border-[#16477A] pl-2 text-xs font-bold text-[#16477A] uppercase tracking-wide">
            Delivery Details
          </div>
          <div className="mt-2 space-y-1">
            {rightRows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 text-[11px]">
                <span className="text-slate-500 font-medium">{label}</span>
                <span className="text-slate-900 font-semibold font-mono text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-sm overflow-hidden">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-[#011635] text-white">
            <tr>
              <th className="py-2 px-3 w-10 font-bold">SL</th>
              <th className="py-2 px-3 font-bold">Item Description</th>
              <th className="py-2 px-3 w-20 font-bold text-center">UoM</th>
              <th className="py-2 px-3 w-20 font-bold text-right">Qty</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 px-3 text-center text-slate-400">No items</td>
              </tr>
            ) : (
              items.map((it, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-3 text-slate-500">{idx + 1}</td>
                  <td className="py-2 px-3">
                    <div className="font-semibold text-slate-900">{it.name}</div>
                    {it.code && <div className="text-[10px] text-slate-500 font-mono">{it.code}</div>}
                    {it.description && <div className="text-[10px] text-slate-500">{it.description}</div>}
                  </td>
                  <td className="py-2 px-3 text-center">{it.unit}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold">{it.qty}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {remarks && (
        <div className="mt-4 text-[11px]">
          <div className="font-semibold text-slate-500">Remarks</div>
          <div className="text-slate-800 mt-0.5">{remarks}</div>
        </div>
      )}
    </>
  );
}
