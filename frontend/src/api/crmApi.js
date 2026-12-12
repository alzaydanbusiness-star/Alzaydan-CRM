/**
 * Al Zaydan CRM - Central Cloudflare D1 API Client
 * 100% Database-First (Zero Mock Data)
 */

const PROD_API_URL = 'https://alzaydan-crm.alzaydan-business.workers.dev';
const envApiUrl = (import.meta.env.VITE_API_URL || '').trim();
const isLocalEnvUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envApiUrl);
const API_BASE = envApiUrl && (!import.meta.env.PROD || !isLocalEnvUrl) ? envApiUrl : PROD_API_URL;

async function apiFetch(endpoint, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    clearTimeout(timeoutId);
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      throw new Error(data?.error || `HTTP Error: ${res.status}`);
    }
    return data;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// ==============================================================
// 0. AUTHENTICATION API
// ==============================================================
export async function loginWithApi(identifier, password) {
  return await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password })
  });
}

export async function refreshSessionFromApi(idOrEmail) {
  return await apiFetch(`/api/auth/session/${encodeURIComponent(idOrEmail)}`);
}

// ==============================================================
// 1. OPPORTUNITIES API
// ==============================================================
export async function fetchOpportunitiesFromApi() {
  return await apiFetch('/api/opportunities');
}

export async function saveOpportunityToApi(opp) {
  return await apiFetch('/api/opportunities', {
    method: 'POST',
    body: JSON.stringify(opp)
  });
}

export async function deleteOpportunityFromApi(id) {
  return await apiFetch(`/api/opportunities/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 2. RECEIPTS API
// ==============================================================
export async function fetchReceiptsFromApi() {
  return await apiFetch('/api/receipts');
}

export async function saveReceiptToApi(receipt) {
  return await apiFetch('/api/receipts', {
    method: 'POST',
    body: JSON.stringify(receipt)
  });
}

export async function deleteReceiptFromApi(id) {
  return await apiFetch(`/api/receipts/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 3. INVENTORY & CATEGORIES API
// ==============================================================
export async function fetchInventoryFromApi() {
  return await apiFetch('/api/inventory');
}

export async function saveInventoryProductToApi(product) {
  return await apiFetch('/api/inventory', {
    method: 'POST',
    body: JSON.stringify(product)
  });
}

export async function deleteInventoryProductFromApi(id) {
  return await apiFetch(`/api/inventory/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export async function fetchInventoryCategoriesFromApi() {
  return await apiFetch('/api/inventory-categories');
}

export async function saveInventoryCategoryToApi(cat) {
  return await apiFetch('/api/inventory-categories', {
    method: 'POST',
    body: JSON.stringify(cat)
  });
}

export async function fetchInventorySuppliersFromApi() {
  return await apiFetch('/api/inventory-suppliers');
}

export async function saveInventorySupplierToApi(supplier) {
  return await apiFetch('/api/inventory-suppliers', {
    method: 'POST',
    body: JSON.stringify(supplier)
  });
}

export async function deleteInventorySupplierFromApi(id) {
  return await apiFetch(`/api/inventory-suppliers/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export async function fetchSupplierContactsFromApi() {
  return await apiFetch('/api/inventory-supplier-contacts');
}

export async function saveSupplierContactToApi(contact) {
  return await apiFetch('/api/inventory-supplier-contacts', {
    method: 'POST',
    body: JSON.stringify(contact)
  });
}

export async function deleteSupplierContactFromApi(id) {
  return await apiFetch(`/api/inventory-supplier-contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 4. TAX INVOICES API
// ==============================================================
export async function fetchInvoicesFromApi() {
  return await apiFetch('/api/invoices');
}

export async function saveInvoiceToApi(invoice) {
  return await apiFetch('/api/invoices', {
    method: 'POST',
    body: JSON.stringify(invoice)
  });
}

export async function deleteInvoiceFromApi(id) {
  return await apiFetch(`/api/invoices/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 5. USERS DIRECTORY API
// ==============================================================
export async function fetchUsersFromApi() {
  return await apiFetch('/api/users');
}

export async function saveUserToApi(user) {
  return await apiFetch('/api/users', {
    method: 'POST',
    body: JSON.stringify(user)
  });
}

export async function deleteUserFromApi(id) {
  return await apiFetch(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 6. QUOTATIONS / COMMERCIAL OFFERS API
// ==============================================================
export async function fetchQuotationsFromApi() {
  return await apiFetch('/api/quotations');
}

export async function saveQuotationToApi(quotation) {
  return await apiFetch('/api/quotations', {
    method: 'POST',
    body: JSON.stringify(quotation)
  });
}

export async function deleteQuotationFromApi(id) {
  return await apiFetch(`/api/quotations/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 7. SALES ORDERS API
// ==============================================================
export async function fetchOrdersFromApi() {
  return await apiFetch('/api/orders');
}

export async function saveOrderToApi(order) {
  return await apiFetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order)
  });
}

export async function deleteOrderFromApi(id) {
  return await apiFetch(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 8. LEADS API
// ==============================================================
export async function fetchLeadsFromApi() {
  return await apiFetch('/api/leads');
}

export async function saveLeadToApi(lead) {
  return await apiFetch('/api/leads', {
    method: 'POST',
    body: JSON.stringify(lead)
  });
}

export async function deleteLeadFromApi(id) {
  return await apiFetch(`/api/leads/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 9. TASKS API
// ==============================================================
export async function fetchTasksFromApi() {
  return await apiFetch('/api/tasks');
}

export async function saveTaskToApi(task) {
  return await apiFetch('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(task)
  });
}

export async function deleteTaskFromApi(id) {
  return await apiFetch(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 10. CUSTOMERS & CONTACTS API
// ==============================================================
export async function fetchCustomersFromApi() {
  return await apiFetch('/api/customers');
}

export async function saveCustomerToApi(customer) {
  return await apiFetch('/api/customers', {
    method: 'POST',
    body: JSON.stringify(customer)
  });
}

export async function deleteCustomerFromApi(id) {
  return await apiFetch(`/api/customers/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

export async function fetchContactsFromApi() {
  return await apiFetch('/api/contacts');
}

export async function saveContactToApi(contact) {
  return await apiFetch('/api/contacts', {
    method: 'POST',
    body: JSON.stringify(contact)
  });
}

export async function deleteContactFromApi(id) {
  return await apiFetch(`/api/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ==============================================================
// 11. HEALTH CHECK
// ==============================================================
export async function checkBackendHealth() {
  try {
    const data = await apiFetch('/api/health');
    return data && data.status === 'ok';
  } catch {
    return false;
  }
}

// ==============================================================
// SYSTEM SETTINGS API
// ==============================================================
export async function fetchSettingsFromApi() {
  return await apiFetch('/api/settings');
}

export async function saveSettingsToApi(settings, updatedBy) {
  return await apiFetch('/api/settings', {
    method: 'PUT',
    body: JSON.stringify({ settings, updatedBy })
  });
}
