import React, { useId } from 'react';
import { AlZaydanLogo } from './AlZaydanLogo';
import { getProductImages } from '../utils/productImages';

/**
 * A4 layout for the Tax Invoice and Delivery Note PDFs.
 *
 * Layout: logo top-left, big title top-right with document number (and Balance
 * Due on invoices), company block, Bill To / Delivery To with the document
 * details on the right, black-header item table, totals, tax summary (invoices
 * only), notes, company stamp with Authorized Signature, and a footer with the
 * website and page number. Company details come from Settings.
 */

const INK = '#111111';
const BRAND = '#12355B';
const FONT = "'Open Sans', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const fmt = (n) =>
  (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function MetaRows({ rows }) {
  if (!rows.length) return null;
  return (
    <table className="text-[12px]" style={{ color: INK }}>
      <tbody>
        {rows.map(([label, value, cls]) => (
          <tr key={label}>
            <td className="py-[3px] pr-6 text-right text-[#333]">{label} :</td>
            <td className={`py-[3px] text-right min-w-[120px] ${cls || ''}`}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function CompanyBlock({ company }) {
  const showCountry = company.address && !/united arab emirates|\buae\b/i.test(company.address);
  return (
    <div className="text-[12px] leading-[1.45]" style={{ color: INK }}>
      <div className="font-bold text-[13px] uppercase">{company.name}</div>
      {company.address && <div className="max-w-[330px]">{company.address}</div>}
      {showCountry && <div>United Arab Emirates</div>}
      {company.trnFormatted && <div>TRN {company.trn}</div>}
      {company.tradeLicense && <div>Trade License No. {company.tradeLicense}</div>}
      {company.phone && <div>{company.phone}</div>}
      {company.email && <div>{company.email}</div>}
      {company.website && <div>{company.website}</div>}
    </div>
  );
}

/** Round company stamp drawn as SVG from the Settings company name. */
export function CompanyStamp({ company, size = 116 }) {
  const uid = useId().replace(/:/g, '');
  const top = String(company.name || '').toUpperCase();
  const bottom = String(company.location || 'UAE').toUpperCase();
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-label="Company stamp" style={{ color: BRAND }}>
      <defs>
        <path id={`${uid}-top`} d="M 34.2 124 A 70 70 0 1 1 165.8 124" />
        <path id={`${uid}-bot`} d="M 22 100 A 78 78 0 0 0 178 100" />
      </defs>
      <circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="100" cy="100" r="87" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <text fill="currentColor" fontSize="13" fontWeight="700" fontFamily={FONT} letterSpacing="1.2">
        <textPath href={`#${uid}-top`} startOffset="50%" textAnchor="middle" {...(top.length > 22 ? { textLength: 270, lengthAdjust: 'spacingAndGlyphs' } : {})}>{top}</textPath>
      </text>
      <text fill="currentColor" fontSize="12" fontWeight="700" fontFamily={FONT} letterSpacing="2">
        <textPath href={`#${uid}-bot`} startOffset="50%" textAnchor="middle">{`★ ${bottom} ★`}</textPath>
      </text>
      <svg x="62" y="66" width="76" height="43" viewBox="740 920 1980 1110" fill="currentColor">
        <path d="M 753.70 2012.73 L 1351.27 1231.30 L 1723.56 1231.25 L 1125.23 2012.73 Z" />
        <path d="M 1356.67 1717.51 L 1508.05 2012.73 L 2052.41 2013.63 L 1902.16 1718.27 Z" />
        <path d="M 1580.90 935.83 L 2129.62 2013.44 L 2460.75 2013.63 L 2061.87 1231.77 L 2483.79 1232.06 L 2710.30 937.54 Z" />
      </svg>
      <text x="100" y="126" textAnchor="middle" fill="currentColor" fontSize="15" fontWeight="800" fontFamily={FONT} letterSpacing="0.5">AL ZAYDAN</text>
      <text x="100" y="138" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="700" fontFamily={FONT} letterSpacing="1.2">INTERNATIONAL FZE</text>
    </svg>
  );
}

function SignatureBlock({ company, preparedBy, receivedBy, isDelivery }) {
  return (
    <div className="flex justify-between items-end mt-6 text-[12px] alz-avoid-break" style={{ color: INK }}>
      <div>
        <div className="text-[11px] font-semibold uppercase text-[#333] mb-1">For {company.name}</div>
        <CompanyStamp company={company} />
        {preparedBy && <div className="font-semibold mt-1">{preparedBy}</div>}
        <div className="text-[13px] mt-1">Authorized Signature</div>
      </div>
      {isDelivery && (
        <div className="text-right text-[#555]">
          <div className="text-[10.5px] uppercase tracking-wide">Received in good condition</div>
          <div className="text-[12px] pt-10 min-h-[1.2em] text-[#111]">{receivedBy || '\u00A0'}</div>
          <div className="border-t border-[#bbb] mt-1 pt-1 text-[11px] min-w-[190px]">Name, Signature &amp; Stamp</div>
        </div>
      )}
    </div>
  );
}

/** On-screen footer. In print the browser draws the footer on every page (see printCss). */
function ScreenFooter({ company }) {
  return (
    <div className="mt-8 print:hidden">
      <div className="border-t border-[#bbb]" />
      <div className="text-[10.5px] text-[#555] pt-1">{company.website}</div>
      <div className="text-right text-[10.5px] text-[#777]">1</div>
    </div>
  );
}

/** Print rules: footer with website and page number on every printed page. */
export function referenceLayoutPrintCss(company) {
  const site = String(company.website || '').replace(/["\\\n\r]/g, '');
  return `
    @media print {
      html, body { height: auto !important; overflow: visible !important; }
      .alz-pdf-root, .alz-pdf-root > main {
        position: static !important; overflow: visible !important; height: auto !important; display: block !important;
      }
      .alz-avoid-break { break-inside: avoid; }
      #alzaydan-printable-doc { padding: 0 14mm !important; min-height: 0 !important; font-family: ${FONT}; }
      @page {
        size: A4 portrait;
        margin: 12mm 0 16mm 0;
        @bottom-left { content: "${site}"; font: 9pt ${FONT}; color: #555; padding-left: 14mm; border-top: 0.5pt solid #bbb; }
        @bottom-right { content: counter(page); font: 9pt ${FONT}; color: #777; padding-right: 14mm; border-top: 0.5pt solid #bbb; }
      }
    }
  `;
}

function Header({ title, docNumber, balanceDue }) {
  return (
    <div className="flex justify-between items-start" style={{ color: INK }}>
      <div className="pt-8">
        <AlZaydanLogo className="w-[170px] h-auto" color={BRAND} />
      </div>
      <div className="text-right">
        <h1 className="text-[34px] font-normal leading-none tracking-wide uppercase" style={{ fontFamily: FONT }}>
          {title}
        </h1>
        <div className="text-[12.5px] font-bold mt-2"># {docNumber}</div>
        {balanceDue && (
          <div className="mt-6">
            <div className="text-[10.5px] font-bold">Balance Due</div>
            <div className="text-[17px] font-bold">{balanceDue}</div>
          </div>
        )}
      </div>
    </div>
  );
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Parses dd-mm-yyyy, yyyy-mm-dd or "12 Dec 2026" into a UTC timestamp, or null. */
function parseDocDate(value) {
  const s = String(value || '').trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})/);
  if (m && MONTHS.includes(m[2].toLowerCase())) return Date.UTC(+m[3], MONTHS.indexOf(m[2].toLowerCase()), +m[1]);
  return null;
}

/** Saved payment terms if there are any, otherwise "Net N" from the gap between invoice and due date. */
function paymentTermsLabel(saved, docDate, dueDate) {
  const text = String(saved || '').trim();
  if (text && text !== '—') return text;
  const from = parseDocDate(docDate);
  const to = parseDocDate(dueDate);
  if (from == null || to == null || to < from) return '';
  const days = Math.round((to - from) / 86400000);
  return days === 0 ? 'Due on Receipt' : `Net ${days}`;
}

export function TaxInvoiceLayout({ ctx }) {
  const {
    company, data, docNumber, docDate, dueDate, preparedBy, customerName, customerLocation, customerCity,
    customerEmail, customerTrn, contactPerson, contactMobile, customFields, paymentLocation, invoiceType,
    refNumber, lpoNumber, lpoDate, paymentStatus, rawAdv, rawBal, notes, productsList, discountLabel,
    gross, disc, netAmt, vatRate, vatAmt, adj, totalAmt, amountInWords, variant
  } = ctx;
  const cur = company.currency;
  // The quotation uses this same layout, without payment rows or the taxable column.
  const isQuote = variant === 'quotation';

  // Per-line taxable value and VAT, shared out so the lines add up to the document totals.
  const lines = productsList.map((p) => {
    const q = parseFloat(p.quantity) || 1;
    const pr = parseFloat(String(p.price || '0').replace(/[^0-9.]/g, '')) || 0;
    const lineTotal = parseFloat(p.total) || q * pr;
    const share = gross > 0 ? lineTotal / gross : 0;
    const taxable = netAmt * share;
    const tax = vatAmt * share;
    return { p, q, pr, lineTotal, taxable, tax, amount: taxable + tax };
  });

  const terms = paymentTermsLabel(data.paymentTerms || data.terms, docDate, dueDate);

  // Reference layout: only Invoice Date, Terms, Due Date and VAT No. on the right.
  const meta = isQuote ? [['Quote Date', docDate]] : [
    ['Invoice Date', docDate],
    terms && ['Terms', terms],
    dueDate && ['Due Date', dueDate],
    customerTrn && ['VAT No.', customerTrn]
  ].filter(Boolean);

  // Everything else stays on the invoice, but as one small grey line.
  const extraMeta = isQuote ? [
    refNumber && refNumber !== '—' && refNumber !== docNumber && ['Reference', refNumber],
    paymentLocation && ['Place of Supply', paymentLocation],
    lpoNumber && ['LPO No.', lpoNumber],
    customerTrn && ['Customer VAT No.', customerTrn],
    preparedBy && ['Prepared By', preparedBy]
  ].filter(Boolean) : [
    paymentLocation && ['Place of Supply', paymentLocation],
    invoiceType && ['Invoice Type', invoiceType],
    refNumber && refNumber !== '—' && ['Ref / Order', refNumber],
    lpoNumber && ['LPO No.', lpoNumber],
    lpoDate && ['LPO Date', lpoDate],
    paymentStatus && ['Status', paymentStatus],
    preparedBy && ['Prepared By', preparedBy]
  ].filter(Boolean);

  const images = [data.productImage1 || data.productImages?.[0], data.productImage2 || data.productImages?.[1]].filter(Boolean);

  return (
    <div className="text-[12px]" style={{ fontFamily: FONT, color: INK }}>
      <Header title={isQuote ? 'Quotation' : 'Tax Invoice'} docNumber={docNumber} balanceDue={isQuote ? '' : `${cur} ${fmt(rawBal)}`} />

      <div className="mt-6">
        <CompanyBlock company={company} />
      </div>

      <div className="flex justify-between items-end gap-8 mt-6">
        <div className="leading-[1.45]">
          <div className="text-[13px] text-[#333]">Bill To</div>
          <div className="font-bold uppercase">{customerName}</div>
          {customerLocation && <div>{customerLocation}</div>}
          {customerCity && !String(customerLocation || '').toLowerCase().includes(customerCity.toLowerCase()) && (
            <div>{customerCity}, UAE</div>
          )}
          {customerTrn && <div>TRN {customerTrn}</div>}
          {(contactPerson || contactMobile || customerEmail || customFields.length > 0) && (
            <div className="mt-1 text-[10.5px] text-[#666] leading-snug">
              {contactPerson && <div>Attn: {contactPerson}</div>}
              {contactMobile && <div>Mobile: {contactMobile}</div>}
              {customerEmail && <div>Email: {customerEmail}</div>}
              {customFields.map((f, i) => (
                <div key={`cf-${i}`}>{f.label}: {f.value}</div>
              ))}
            </div>
          )}
        </div>
        <MetaRows rows={meta} />
      </div>

      {extraMeta.length > 0 && (
        <div className="mt-3 text-[10.5px] text-[#666] leading-relaxed">
          {extraMeta.map(([k, v], i) => (
            <span key={k}>
              {i > 0 && <span className="mx-1.5 text-[#bbb]">|</span>}
              {k}: <span className="text-[#333]">{v}</span>
            </span>
          ))}
        </div>
      )}

      {/* Items */}
      <table className="w-full mt-4 border-collapse text-[12px]">
        <thead>
          <tr className="text-white" style={{ background: INK, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
            <th className="py-2.5 px-2 w-8 text-center font-normal">#</th>
            <th className="py-2.5 px-2 text-left font-normal">Item &amp; Description</th>
            <th className="py-2.5 px-2 text-right font-normal w-16">Qty</th>
            <th className="py-2.5 px-2 text-right font-normal w-[72px]">Rate</th>
            {!isQuote && <th className="py-2.5 px-2 text-right font-normal w-[84px] leading-tight">Taxable<br />Amount</th>}
            <th className="py-2.5 px-2 text-right font-normal w-[72px]">Tax</th>
            <th className="py-2.5 px-2 text-right font-normal w-[88px]">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map(({ p, q, pr, taxable, tax, amount }, idx) => (
            <tr key={p.id || idx} className="border-b border-[#ccc] align-top alz-avoid-break">
              <td className="py-3 px-2 text-center">{idx + 1}</td>
              <td className="py-3 px-2">
                <div className="flex gap-2 items-start">
                  {(() => {
                    const own = getProductImages(p);
                    const itemImages = own.length > 0 ? own : idx === 0 && images[0] ? [images[0]] : [];
                    return itemImages.length > 0 ? (
                      <div className="flex gap-1 shrink-0">
                        {itemImages.map((src, i) => (
                          <img key={i} src={src} alt="" className="w-12 h-12 object-contain border border-[#ddd]" />
                        ))}
                      </div>
                    ) : null;
                  })()}
                  <div>
                    <div>{p.itemName || 'Item'}</div>
                    {p.description && <div className="text-[10.5px] text-[#555] mt-0.5">{p.description}</div>}
                    {(p.itemCode || p.brand) && (
                      <div className="text-[10.5px] text-[#555] mt-0.5">
                        {p.itemCode && <span>Code: {p.itemCode}</span>}
                        {p.itemCode && p.brand && <span> · </span>}
                        {p.brand && <span>Brand: {p.brand}</span>}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="py-3 px-2 text-right">
                {fmt(q)}
                <div className="text-[10px] text-[#555]">{p.uom || 'Pcs'}</div>
              </td>
              <td className="py-3 px-2 text-right">{fmt(pr)}</td>
              {!isQuote && <td className="py-3 px-2 text-right">{fmt(taxable)}</td>}
              <td className="py-3 px-2 text-right">
                {fmt(tax)}
                <div className="text-[10px] text-[#555]">{vatAmt > 0 ? `${fmt(vatRate)}%` : '0.00%'}</div>
              </td>
              <td className="py-3 px-2 text-right">{fmt(amount)}</td>
            </tr>
          ))}
          <tr className="border-b border-[#ccc]">
            <td colSpan={4} className="py-3 px-2 text-right font-bold">Sub Total</td>
            {!isQuote && <td className="py-3 px-2 text-right">{fmt(netAmt)}</td>}
            <td className="py-3 px-2 text-right">{fmt(vatAmt)}</td>
            <td className="py-3 px-2 text-right">{fmt(netAmt + vatAmt)}</td>
          </tr>
        </tbody>
      </table>

      {/* Totals: like the reference, just Total and a shaded Balance Due.
          Discount, adjustment and advance only appear when they are not zero. */}
      <div className="flex justify-between gap-6 alz-avoid-break">
        <div className="flex-1 pt-3">
          {images.length > 0 && (
            <div className="mb-3">
              <div className="text-[11px] font-semibold text-[#333] mb-1">Product:</div>
              <div className="flex gap-2">
                {images.map((src, i) => (
                  <img key={i} src={src} alt={`Product ${i + 1}`} className="w-24 h-20 object-contain border border-[#ddd] p-1" />
                ))}
              </div>
            </div>
          )}
          {amountInWords && (
            <div className="text-[10.5px] text-[#666] italic">{amountInWords}</div>
          )}
        </div>
        <div className="w-[300px] text-[12px] pt-1">
          {disc > 0 && <TotalRow label={discountLabel} value={`(-) ${fmt(disc)}`} />}
          {adj !== 0 && <TotalRow label="Adjustment" value={fmt(adj)} />}
          {isQuote ? (
            <div
              className="flex justify-between py-3 px-3 mt-1 font-bold"
              style={{ background: '#F2F2F2', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
            >
              <span className="flex-1 text-right pr-8">Total</span>
              <span>{cur} {fmt(totalAmt)}</span>
            </div>
          ) : (
            <>
              <TotalRow label="Total" value={`${cur} ${fmt(totalAmt)}`} bold />
              {rawAdv > 0 && <TotalRow label="Payment Made" value={`(-) ${fmt(rawAdv)}`} />}
              <div
                className="flex justify-between py-3 px-3 mt-1 font-bold"
                style={{ background: '#F2F2F2', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
              >
                <span className="flex-1 text-right pr-8">Balance Due</span>
                <span>{cur} {fmt(rawBal)}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tax summary */}
      <div className="mt-8 alz-avoid-break">
        <div className="text-[13px] mb-1.5">Tax Summary</div>
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="text-white" style={{ background: INK, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
              <th className="py-2 px-2 text-left font-normal">Tax Details</th>
              <th className="py-2 px-2 text-right font-normal w-40">Taxable Amount ({cur})</th>
              <th className="py-2 px-2 text-right font-normal w-36">Tax Amount ({cur})</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-[#ccc]">
              <td className="py-2.5 px-2">{vatAmt > 0 ? `Standard Rate (${vatRate}%)` : 'Zero Rated / Out of Scope (0%)'}</td>
              <td className="py-2.5 px-2 text-right">{fmt(netAmt)}</td>
              <td className="py-2.5 px-2 text-right">{fmt(vatAmt)}</td>
            </tr>
            <tr className="border-b border-[#999] font-bold">
              <td className="py-2.5 px-2">Total</td>
              <td className="py-2.5 px-2 text-right">{cur} {fmt(netAmt)}</td>
              <td className="py-2.5 px-2 text-right">{cur} {fmt(vatAmt)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Notes */}
      <div className="mt-8 alz-avoid-break">
        <div className="text-[13px]">Notes</div>
        <div className="text-[11px] mt-1 whitespace-pre-line">{notes || (isQuote ? 'Looking forward for your business.' : 'Thanks for your business.')}</div>
      </div>

      <SignatureBlock company={company} preparedBy={preparedBy} />

      <ScreenFooter company={company} />
    </div>
  );
}

function TotalRow({ label, value, bold }) {
  return (
    <div className={`flex justify-between py-2 px-3 ${bold ? 'font-bold' : ''}`}>
      <span className="flex-1 text-right pr-8">{label}</span>
      <span>{value}</span>
    </div>
  );
}

export function DeliveryNoteLayout({ ctx, cleanField }) {
  const { company, data, preparedBy } = ctx;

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

  const customer = cleanField(data.customer || data.customerName) || '—';
  const customerTrn = cleanField(data.customerTrn || data.trn);
  const customerAddress = cleanField(data.customerAddress);
  const location = cleanField(data.location);
  const contactNumber = cleanField(data.contactNumber);
  const receivedBy = cleanField(data.receivedBy);
  const remarks = cleanField(data.remarks);
  const number = cleanField(data.number || data.deliveryNumber) || 'DRAFT';

  const meta = [
    ['Date', cleanField(data.date)],
    ['VAT No.', customerTrn],
    ['Type', cleanField(data.type)],
    ['Sales Order', cleanField(data.order)],
    ['Tax Invoice', cleanField(data.invoice)],
    ['LPO No.', cleanField(data.lpo || data.lpoNumber)],
    ['LPO Date', cleanField(data.lpoDate)],
    ['Reference', cleanField(data.reference)],
    ['Gate Pass No.', cleanField(data.gatePassNo)],
    ['Vehicle No.', cleanField(data.vehicleNo)],
    ['Driver', cleanField(data.driverName)]
  ].filter(([, v]) => v);

  // Reference layout shows only Date and VAT No. on the right; the other delivery
  // details stay on the PDF but as a small grey line so the page reads the same.
  const mainMeta = meta.filter(([k]) => k === 'Date' || k === 'VAT No.');
  const extraMeta = meta.filter(([k]) => k !== 'Date' && k !== 'VAT No.');

  return (
    <div className="text-[12px]" style={{ fontFamily: FONT, color: INK }}>
      <Header
        title="Delivery Note"
        docNumber={number}
        balanceDue={Number.isFinite(Number(data.balanceDue)) && data.balanceDue !== null && data.balanceDue !== '' ? `${company.currency} ${fmt(Number(data.balanceDue))}` : ''}
      />

      <div className="mt-8">
        <CompanyBlock company={company} />
      </div>

      <div className="flex justify-between items-end gap-8 mt-8">
        <div className="leading-[1.45]">
          <div className="text-[13px] text-[#333]">Bill To</div>
          <div className="font-bold uppercase">{customer}</div>
          {customerAddress && <div>{customerAddress}</div>}
          {customerTrn && <div>TRN {customerTrn}</div>}

          {(location || contactNumber || receivedBy) && (
            <>
              <div className="text-[13px] text-[#333] mt-4">Delivery To</div>
              {location && <div>{location}</div>}
              {contactNumber && <div>{contactNumber}</div>}
              {receivedBy && <div className="text-[11px] text-[#555]">Attn: {receivedBy}</div>}
            </>
          )}
        </div>
        <MetaRows rows={mainMeta} />
      </div>

      {extraMeta.length > 0 && (
        <div className="mt-3 text-[10.5px] text-[#666] leading-relaxed">
          {extraMeta.map(([k, v], i) => (
            <span key={k}>
              {i > 0 && <span className="mx-1.5 text-[#bbb]">|</span>}
              {k}: <span className="text-[#333]">{v}</span>
            </span>
          ))}
        </div>
      )}

      <table className="w-full mt-4 border-collapse text-[12px]">
        <thead>
          <tr className="text-white" style={{ background: INK, WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
            <th className="py-2.5 px-2 w-10 text-center font-normal">#</th>
            <th className="py-2.5 px-2 text-left font-normal">Item &amp; Description</th>
            <th className="py-2.5 px-2 text-right font-normal w-24">Qty</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr className="border-b border-[#ccc]">
              <td colSpan={3} className="py-4 px-2 text-center text-[#777]">No items</td>
            </tr>
          ) : (
            items.map((it, idx) => (
              <tr key={idx} className="border-b border-[#ccc] align-top alz-avoid-break">
                <td className="py-3 px-2 text-center">{idx + 1}</td>
                <td className="py-3 px-2">
                  <div>{it.name}</div>
                  {(it.code || it.description) && (
                    <div className="text-[10.5px] text-[#666]">
                      {[it.code && `Code: ${it.code}`, it.description].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </td>
                <td className="py-3 px-2 text-right">
                  {fmt(it.qty)}
                  <div className="text-[10px] text-[#666]">{it.unit}</div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="mt-12 alz-avoid-break">
        <div className="text-[13px]">Notes</div>
        {remarks && <div className="text-[11px] mt-1 whitespace-pre-line">{remarks}</div>}
        <div className="text-[11px] mt-1">Thanks for your business.</div>
      </div>

      <SignatureBlock company={company} preparedBy={preparedBy} receivedBy={receivedBy} isDelivery />

      <ScreenFooter company={company} />
    </div>
  );
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "04-12-2026" or "2026-12-04" -> "04 Dec 2026"; anything else is shown as given. */
function prettyDate(value) {
  const t = parseDocDate(value);
  if (t == null) return String(value || '');
  const d = new Date(t);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Payment receipt in the reference layout: header, amount box, received from, payment-for table. */
export function PaymentReceiptLayout({ ctx, cleanField }) {
  const { company, data } = ctx;
  const cur = company.currency;
  const num = (v) => {
    const n = parseFloat(String(v ?? '').replace(/[^0-9.-]/g, ''));
    return Number.isFinite(n) ? n : 0;
  };
  const amount = num(data.rawAmount ?? data.amount);
  const ref = cleanField(data.refNo);
  const rows = [
    ['Payment Date', prettyDate(cleanField(data.date || data.receiptDate))],
    ['Reference Number', ref && ref !== 'CASH-REC' ? ref : ''],
    ['Payment Mode', cleanField(data.type || data.paymentMode) || 'Cash']
  ];
  const invoiceNo = cleanField(data.invoiceRef);
  const invoiceAmount = data.invoiceAmount != null && data.invoiceAmount !== '' ? num(data.invoiceAmount) : amount;
  const customer = cleanField(data.customer || data.customerName) || '—';
  const notes = cleanField(data.notes);
  const line = { borderColor: '#d9d9d9' };

  return (
    <div className="text-[12px]" style={{ fontFamily: FONT, color: INK }}>
      {/* Header: logo, then company details from Settings */}
      <div className="flex items-start gap-10 pb-6 border-b" style={line}>
        <div className="pt-3 shrink-0">
          <AlZaydanLogo className="w-[150px] h-auto" color={BRAND} />
        </div>
        <div className="text-[11.5px] leading-[1.5] text-[#555]">
          <div className="font-bold text-[15px] uppercase mb-1" style={{ color: INK }}>{company.name}</div>
          {company.address && <div className="max-w-[340px]">{company.address}</div>}
          {company.address && !/united arab emirates|\buae\b/i.test(company.address) && <div>United Arab Emirates</div>}
          {company.trnFormatted && <div>TRN {company.trn}</div>}
          {company.tradeLicense && <div>Trade License No. {company.tradeLicense}</div>}
          {company.phone && <div>{company.phone}</div>}
          {company.email && <div>{company.email}</div>}
          {company.website && <div>{company.website}</div>}
        </div>
      </div>

      <div className="text-center text-[14px] tracking-[0.08em] uppercase mt-6 mb-8">Payment Receipt</div>

      <div className="flex justify-between items-start gap-8">
        <div className="flex-1 max-w-[380px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-end py-2.5">
              <span className="w-[140px] shrink-0 text-[#555]">{k}</span>
              <span className="flex-1 border-b pb-1 font-semibold min-h-[1.4em]" style={line}>{v}</span>
            </div>
          ))}
        </div>
        <div
          className="w-[190px] text-center text-white py-6 px-4"
          style={{ background: '#78AE4E', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}
        >
          <div className="text-[12px]">Amount Received</div>
          <div className="text-[20px] mt-1">{cur} {fmt(amount)}</div>
        </div>
      </div>

      <div className="mt-10">
        <div className="text-[11.5px] font-semibold text-[#555]">Received From</div>
        <div className="font-bold text-[13px] mt-2">{customer}</div>
      </div>

      {notes && <div className="mt-4 text-[11px] text-[#666] whitespace-pre-line">{notes}</div>}

      <div className="mt-10 pt-6 border-t alz-avoid-break" style={line}>
        <div className="text-[15px] font-semibold mb-3">Payment for</div>
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr style={{ background: '#EFEFEF', WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' }}>
              <th className="py-2.5 px-3 text-left font-normal">Invoice Number</th>
              <th className="py-2.5 px-3 text-left font-normal">Invoice Date</th>
              <th className="py-2.5 px-3 text-right font-normal">Invoice Amount</th>
              <th className="py-2.5 px-3 text-right font-normal">Payment Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b" style={line}>
              <td className="py-3 px-3">{invoiceNo || '—'}</td>
              <td className="py-3 px-3">{prettyDate(cleanField(data.invoiceDate)) || '—'}</td>
              <td className="py-3 px-3 text-right">{cur} {fmt(invoiceAmount)}</td>
              <td className="py-3 px-3 text-right">{cur} {fmt(amount)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <ScreenFooter company={company} />
    </div>
  );
}
