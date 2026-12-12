// Al Zaydan CRM - Production Inventory & Product Storage Service
// 100% Cloudflare D1 Database-First (Zero Mock Products)
import {
  fetchInventoryFromApi,
  saveInventoryProductToApi,
  deleteInventoryProductFromApi,
  fetchInventoryCategoriesFromApi,
  saveInventoryCategoryToApi,
  fetchInventorySuppliersFromApi,
  saveInventorySupplierToApi,
  deleteInventorySupplierFromApi
} from '../api/crmApi';

export const DEFAULT_INVENTORY_CATEGORIES = [
  { id: 'general', name: 'General', code: 'GEN' },
  { id: 'vehicles', name: 'Vehicles / Automotive', code: 'VEH' },
  { id: 'spare_parts', name: 'Spare Parts & Accessories', code: 'SPR' },
  { id: 'electronics', name: 'Electronics & Equipment', code: 'ELE' }
];

export const INVENTORY_UNITS = [
  'PCS',
  'SET',
  'UNIT',
  'MTR',
  'BOX',
  'LOT',
  'ROLL',
  'KG'
];

export const INITIAL_INVENTORY_PRODUCTS = [];

let memoryProductsCache = [];
let memoryCategoriesCache = [...DEFAULT_INVENTORY_CATEGORIES];
let memorySuppliersCache = [];

export function getDeletedInventoryIds() {
  return [];
}

export function saveDeletedInventoryIds() {
  // No-op in D1-backed mode
}

export function sanitizeProduct(p) {
  const purchasePrice = parseFloat(p.purchase_price ?? p.purchasePrice) || 0;
  const sellingPrice = parseFloat(p.selling_price ?? p.sellingPrice) || 0;
  const shippingCost = parseFloat(p.shipping_cost ?? p.shippingCost) || 0;
  const qty = parseInt(p.quantity ?? p.stock, 10) || 0;
  const minStock = parseInt(p.min_stock ?? p.lowStockAlert, 10) || 5;

  let status = 'In Stock';
  if (qty <= 0) {
    status = 'Out of Stock';
  } else if (qty <= minStock) {
    status = 'Low Stock';
  }

  return {
    id: p.id !== undefined && p.id !== null ? p.id : `prod-${Date.now()}`,
    product_name: String(p.product_name || p.name || 'Untitled Product').trim(),
    product_code: String(p.product_code || p.code || `PRD-${Date.now().toString().slice(-4)}`).trim(),
    category_id: String(p.category_id || p.category || 'general').trim(),
    description: String(p.description || '').trim(),
    purchase_price: purchasePrice,
    selling_price: sellingPrice,
    shipping_cost: shippingCost,
    quantity: qty,
    unit: String(p.unit || 'PCS').toUpperCase().trim(),
    min_stock: minStock,
    product_image: p.product_image || p.image1 || '',
    product_image2: p.product_image2 || p.image2 || '',
    supplier_id: String(p.supplier_id || '').trim(),
    status,
    created_at: p.created_at || new Date().toISOString().split('T')[0],
    updated_at: p.updated_at || new Date().toISOString().split('T')[0]
  };
}

export function getStoredCategories() {
  return memoryCategoriesCache;
}

export function saveStoredCategories(categories) {
  if (Array.isArray(categories) && categories.length > 0) {
    memoryCategoriesCache = categories;
  }
}

export function addInventoryCategory(name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return null;
  const id = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const existing = memoryCategoriesCache.find(
    (c) => c.id === id || c.name.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing;
  const newCat = {
    id,
    name: cleanName,
    code: cleanName.slice(0, 3).toUpperCase()
  };
  memoryCategoriesCache = [...memoryCategoriesCache, newCat];
  saveInventoryCategoryToApi(newCat).catch((err) => console.error('Failed to save category to D1:', err));
  return newCat;
}

// ==============================================================
// SUPPLIERS (each product can be linked to one supplier)
// ==============================================================
export function sanitizeSupplier(s) {
  return {
    id: s.id ? String(s.id) : `sup-${Date.now()}`,
    name: String(s.name || '').trim(),
    contact_person: String(s.contact_person || '').trim(),
    phone: String(s.phone || '').trim(),
    email: String(s.email || '').trim(),
    address: String(s.address || '').trim(),
    trn: String(s.trn || '').trim(),
    notes: String(s.notes || '').trim()
  };
}

export function getStoredSuppliers() {
  return memorySuppliersCache;
}

export function getSupplierById(id) {
  if (!id) return null;
  return memorySuppliersCache.find((s) => String(s.id) === String(id)) || null;
}

function sortSuppliers(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

// Creates a new supplier, or updates it when data.id matches an existing one.
export function saveInventorySupplier(data) {
  const clean = sanitizeSupplier(data);
  if (!clean.name) return null;
  const exists = memorySuppliersCache.some((s) => s.id === clean.id);
  memorySuppliersCache = sortSuppliers(
    exists
      ? memorySuppliersCache.map((s) => (s.id === clean.id ? clean : s))
      : [...memorySuppliersCache, clean]
  );
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
  saveInventorySupplierToApi(clean).catch((err) => console.error('Failed to save supplier to D1:', err));
  return clean;
}

export function deleteInventorySupplier(id) {
  memorySuppliersCache = memorySuppliersCache.filter((s) => String(s.id) !== String(id));
  memoryProductsCache = memoryProductsCache.map((p) =>
    String(p.supplier_id) === String(id) ? { ...p, supplier_id: '' } : p
  );
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
  deleteInventorySupplierFromApi(id).catch((err) => console.error('Failed to delete supplier from D1:', err));
  return true;
}

export function getStoredInventory() {
  return memoryProductsCache;
}

export function saveStoredInventory(products) {
  if (!Array.isArray(products)) return;
  memoryProductsCache = products.map(sanitizeProduct);
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
}

export async function syncInventoryFromD1() {
  try {
    const [apiProducts, apiCats, apiSuppliers] = await Promise.all([
      fetchInventoryFromApi(),
      fetchInventoryCategoriesFromApi().catch(() => []),
      fetchInventorySuppliersFromApi().catch(() => null)
    ]);
    if (Array.isArray(apiSuppliers)) {
      memorySuppliersCache = sortSuppliers(apiSuppliers.map(sanitizeSupplier).filter((s) => s.name));
    }
    if (Array.isArray(apiCats) && apiCats.length > 0) {
      const merged = [...DEFAULT_INVENTORY_CATEGORIES];
      apiCats.forEach((c) => {
        if (!merged.some((m) => m.id === c.id)) merged.push(c);
      });
      memoryCategoriesCache = merged;
    }
    if (Array.isArray(apiProducts)) {
      const sanitized = apiProducts.map(sanitizeProduct);
      memoryProductsCache = sanitized;
      window.dispatchEvent(new Event('alzaydan_inventory_updated'));
      return sanitized;
    }
  } catch (err) {
    console.error('Failed to sync inventory from D1:', err);
  }
  return memoryProductsCache;
}

export function addInventoryProduct(productData) {
  const id = `prod-${Date.now()}`;
  let code = productData.product_code?.trim();
  if (!code) {
    code = `PRD-2026-${String(Date.now()).slice(-4)}`;
  }

  const newProduct = sanitizeProduct({
    ...productData,
    id,
    product_code: code,
    created_at: new Date().toISOString().split('T')[0],
    updated_at: new Date().toISOString().split('T')[0]
  });

  memoryProductsCache = [newProduct, ...memoryProductsCache];
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
  saveInventoryProductToApi(newProduct).catch((err) =>
    console.error('Failed to save product to D1:', err)
  );
  return newProduct;
}

export function updateInventoryProduct(id, updatedFields) {
  const index = memoryProductsCache.findIndex((p) => String(p.id) === String(id));
  if (index === -1) return null;

  const existing = memoryProductsCache[index];
  const updated = sanitizeProduct({
    ...existing,
    ...updatedFields,
    id: existing.id,
    updated_at: new Date().toISOString().split('T')[0]
  });

  const next = [...memoryProductsCache];
  next[index] = updated;
  memoryProductsCache = next;
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
  saveInventoryProductToApi(updated).catch((err) =>
    console.error('Failed to update product in D1:', err)
  );
  return updated;
}

export function deleteInventoryProduct(id) {
  const toDelete = memoryProductsCache.find((p) => String(p.id) === String(id));
  memoryProductsCache = memoryProductsCache.filter((p) => String(p.id) !== String(id));
  window.dispatchEvent(new Event('alzaydan_inventory_updated'));
  deleteInventoryProductFromApi(toDelete?.id || toDelete?.product_code || id).catch((err) =>
    console.error('Failed to delete product from D1:', err)
  );
  return true;
}

export function adjustInventoryStock(id, changeAmount) {
  const product = memoryProductsCache.find((p) => String(p.id) === String(id));
  if (!product) return null;
  const newQty = Math.max(0, product.quantity + Number(changeAmount));
  return updateInventoryProduct(id, { quantity: newQty });
}

export async function syncCloudInventory() {
  return await syncInventoryFromD1();
}
