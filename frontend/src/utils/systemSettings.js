/**
 * System settings: defaults, local cache, and backend load/save.
 * Settings are stored on the backend (GET/PUT /api/settings) and cached in
 * localStorage so the page and other modules still work if the API is down.
 */
import { fetchSettingsFromApi, saveSettingsToApi } from '../api/crmApi';

export const SETTINGS_STORAGE_KEY = 'alzaydan_system_settings';

export const DEFAULT_SETTINGS = {
  general: {
    companyName: 'Al Zaydan International FZE',
    tradeLicense: 'FZE-DXB-883921-2026',
    trnNumber: '100234567800003',
    industry: 'Commercial Air Conditioning & Industrial Cooling Systems',
    chamberNo: '349120',
    address: 'Business Center 4, Level 5, JAFZA One, Jebel Ali Free Zone, Dubai, UAE',
    email: 'info@alzaydan.ae',
    phone: '+971 4 881 9900',
    website: 'https://www.alzaydan.ae',
    workingHours: 'Mon - Sat: 08:00 AM - 06:00 PM (GST)'
  },
  fiscal: {
    baseCurrency: 'AED (United Arab Emirates Dirham)',
    vatRate: '5.0',
    usdRate: '3.6725',
    sarRate: '0.9790',
    eurRate: '3.9850',
    gbpRate: '4.6520',
    decimalPlaces: '2 Decimals (0.00)',
    autoCalculateVat: true,
    oppPrefix: 'OPP-2026-',
    coPrefix: 'CO-2026-',
    soPrefix: 'SO-2026-',
    invPrefix: 'INV-2026-',
    recPrefix: 'REC-2026-',
    dnPrefix: 'DN-2026-'
  },
  permissions: {
    'Super Admin': {
      dashboardView: true,
      dashboardExport: true,
      tasksManage: true,
      leadsManage: true,
      leadsExport: true,
      customersManage: true,
      customersCredit: true,
      salesCreate: true,
      salesApprove: true,
      salesDiscount: true,
      invoicesIssue: true,
      receiptsAccept: true,
      deliveryDispatch: true,
      reportsRun: true,
      reportsCustomize: true,
      settingsModify: true
    },
    'Sales Manager': {
      dashboardView: true,
      dashboardExport: true,
      tasksManage: true,
      leadsManage: true,
      leadsExport: true,
      customersManage: true,
      customersCredit: true,
      salesCreate: true,
      salesApprove: true,
      salesDiscount: true,
      invoicesIssue: true,
      receiptsAccept: true,
      deliveryDispatch: true,
      reportsRun: true,
      reportsCustomize: true,
      settingsModify: false
    },
    'Team Lead': {
      dashboardView: true,
      dashboardExport: false,
      tasksManage: true,
      leadsManage: true,
      leadsExport: false,
      customersManage: true,
      customersCredit: false,
      salesCreate: true,
      salesApprove: false,
      salesDiscount: false,
      invoicesIssue: true,
      receiptsAccept: true,
      deliveryDispatch: true,
      reportsRun: true,
      reportsCustomize: false,
      settingsModify: false
    },
    'Sales Executive': {
      dashboardView: true,
      dashboardExport: false,
      tasksManage: true,
      leadsManage: true,
      leadsExport: false,
      customersManage: true,
      customersCredit: false,
      salesCreate: true,
      salesApprove: false,
      salesDiscount: false,
      invoicesIssue: false,
      receiptsAccept: true,
      deliveryDispatch: false,
      reportsRun: false,
      reportsCustomize: false,
      settingsModify: false
    }
  },
  security: {
    sessionTimeout: '30 Minutes',
    twoFactorAuth: true,
    whatsappAlerts: true,
    emailAlerts: true,
    highValueLeadNotification: true,
    overduePaymentAlert: true,
    deliveryConfirmNotification: true
  }
};

const clone = (v) => JSON.parse(JSON.stringify(v));

/** Merge saved values over defaults so newly added fields always have a value. */
export function mergeWithDefaults(saved) {
  const base = clone(DEFAULT_SETTINGS);
  if (!saved || typeof saved !== 'object') return base;
  for (const section of ['general', 'fiscal', 'security']) {
    if (saved[section] && typeof saved[section] === 'object') {
      base[section] = { ...base[section], ...saved[section] };
    }
  }
  if (saved.permissions && typeof saved.permissions === 'object') {
    for (const role of Object.keys(base.permissions)) {
      base.permissions[role] = { ...base.permissions[role], ...(saved.permissions[role] || {}) };
    }
  }
  return base;
}

export function getCachedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return mergeWithDefaults(raw ? JSON.parse(raw) : null);
  } catch {
    return clone(DEFAULT_SETTINGS);
  }
}

function cacheSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage full or unavailable
  }
}

/** Load from the backend; falls back to the local cache. */
export async function loadSettings() {
  try {
    const res = await fetchSettingsFromApi();
    if (res?.settings) {
      const merged = mergeWithDefaults(res.settings);
      cacheSettings(merged);
      return { settings: merged, source: 'server', updatedAt: res.updatedAt || null };
    }
    return { settings: getCachedSettings(), source: 'default', updatedAt: null };
  } catch {
    return { settings: getCachedSettings(), source: 'local', updatedAt: null };
  }
}

/** Save to the backend and the local cache. Returns { savedToServer, error }. */
export async function saveSettings(settings, updatedBy) {
  const merged = mergeWithDefaults(settings);
  cacheSettings(merged);
  try {
    await saveSettingsToApi(merged, updatedBy);
    return { savedToServer: true, error: null };
  } catch (err) {
    return { savedToServer: false, error: err?.message || 'Network error' };
  }
}

/** Returns a list of human-readable problems, empty when valid. */
export function validateSettings(settings) {
  const errors = [];
  const g = settings.general || {};
  const f = settings.fiscal || {};
  if (!String(g.companyName || '').trim()) errors.push('Legal Company Name is required');
  if (g.trnNumber && !/^\d{15}$/.test(String(g.trnNumber).replace(/\s/g, ''))) {
    errors.push('TRN must be 15 digits');
  }
  if (g.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email)) errors.push('Official Contact Email is not valid');
  const vat = parseFloat(f.vatRate);
  if (!Number.isFinite(vat) || vat < 0 || vat > 100) errors.push('VAT rate must be a number between 0 and 100');
  for (const [key, label] of [['usdRate', 'USD peg'], ['sarRate', 'SAR peg']]) {
    const n = parseFloat(f[key]);
    if (!Number.isFinite(n) || n <= 0) errors.push(`${label} must be a positive number`);
  }
  if (!String(f.baseCurrency || '').trim()) errors.push('Primary Commercial Currency is required');
  return errors;
}
