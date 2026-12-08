// Shared helpers for the Add / Edit Tax Invoice form.

import { getCompanyProfile } from './systemSettings';

// Company details shown in "Your Details". They come from Settings, the same
// values printed on the tax invoice PDF header, so the form and the PDF always agree.
export function getCompanyDetails() {
  const c = getCompanyProfile();
  return {
    businessName: c.name.toUpperCase(),
    phone: c.phone,
    trn: c.trn,
    email: c.email,
    address: c.address,
    location: c.location
  };
}

export const UAE_LOCATIONS = ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah', 'Al Ain'];

export function getTaxTypes() {
  const rate = getCompanyProfile().vatRate;
  return [
    { id: 'vat5', label: `UAE VAT (${rate}%)`, vatType: 'With VAT', vatRate: String(rate) },
    { id: 'zero', label: 'Zero Rated (0%)', vatType: 'With VAT', vatRate: '0' },
    { id: 'none', label: 'No VAT', vatType: 'Without VAT', vatRate: '0' }
  ];
}

export const num = (v) => {
  const n = parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmtAED = (n) =>
  `AED ${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fmt2 = (n) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// DD-MM-YYYY <-> YYYY-MM-DD helpers (invoices store DD-MM-YYYY)
export const ddmmyyyyToIso = (s) => {
  const m = String(s || '').match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (!m) return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? s : '';
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
};
export const isoToDdmmyyyy = (s) => {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
export const todayPlusDays = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
};

export const lineAmount = (p) => round2(num(p?.quantity) * num(p?.price));

/**
 * Single source of truth for invoice totals. Subtotal is pre-VAT, VAT is added once
 * on (subtotal - discount), then adjustment. This mirrors computeDocumentFinancials()
 * used by the PDF, given subtotal / discount (absolute) / vatRate / vatType / adjustment.
 */
export function computeInvoiceTotals(form) {
  const items = Array.isArray(form?.products) ? form.products : [];
  const subtotal = round2(items.length > 0 ? items.reduce((s, p) => s + lineAmount(p), 0) : num(form?.amount));
  const discValue = num(form?.discountValue ?? form?.discount);
  const discountAmt = round2(
    Math.min(subtotal, Math.max(0, form?.discountType === '%' ? (subtotal * discValue) / 100 : discValue))
  );
  const net = round2(Math.max(0, subtotal - discountAmt));
  const vatRate = num(form?.vatRate);
  const withVat = form?.vatType !== 'Without VAT';
  const vat = withVat ? round2((net * vatRate) / 100) : 0;
  const adjustment = num(form?.adjustment);
  const total = round2(net + vat + adjustment);
  const advancePaid = num(form?.advancePaid);
  const balance = round2(Math.max(0, total - advancePaid));
  return { subtotal, discountAmt, net, vatRate: withVat ? vatRate : 0, vat, adjustment, total, advancePaid, balance };
}
