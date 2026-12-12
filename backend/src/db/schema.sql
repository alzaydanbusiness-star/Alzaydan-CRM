-- ==============================================================
-- AL ZAYDAN INTERNATIONAL FZE CRM - CLOUDFLARE D1 DATABASE SCHEMA
-- Database: al-zaydan-crm-db (d4a568fa-8a32-4253-905e-6b2524c503bb)
-- Zero Mock Data - Production Schema
-- ==============================================================

-- 1. USERS & EMPLOYEES DIRECTORY
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  username TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Sales Executive',
  role_tier TEXT NOT NULL DEFAULT 'staff',
  crm_profile TEXT DEFAULT 'Sales Executive',
  organizational_position TEXT DEFAULT 'Sales Executive',
  designation TEXT DEFAULT 'Sales Executive',
  department TEXT DEFAULT 'Sales & Marketing',
  reports_to TEXT DEFAULT 'Team Lead',
  mobile TEXT,
  dob TEXT,
  join_date TEXT,
  image TEXT,
  status TEXT DEFAULT 'Active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. LEADS
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  lead_name TEXT NOT NULL,
  company_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  source TEXT DEFAULT 'Inbound Direct',
  assigned_to TEXT,
  status TEXT DEFAULT 'Pending',
  notes TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. OPPORTUNITIES PIPELINE
CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  customer TEXT NOT NULL,
  owner TEXT NOT NULL,
  stage TEXT DEFAULT 'Enquiry',
  win_probability INTEGER DEFAULT 10,
  amount REAL DEFAULT 0,
  close_date TEXT,
  date TEXT,
  status TEXT DEFAULT 'Open',
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. QUOTATIONS / COMMERCIAL OFFERS
CREATE TABLE IF NOT EXISTS quotations (
  id TEXT PRIMARY KEY,
  quotation_no TEXT UNIQUE NOT NULL,
  opportunity_ref TEXT,
  customer TEXT NOT NULL,
  owner TEXT NOT NULL,
  subtotal REAL DEFAULT 0,
  vat REAL DEFAULT 0,
  total REAL DEFAULT 0,
  status TEXT DEFAULT 'Pending',
  date TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 5. SALES ORDERS
CREATE TABLE IF NOT EXISTS sales_orders (
  id TEXT PRIMARY KEY,
  order_no TEXT UNIQUE NOT NULL,
  quotation_ref TEXT,
  customer TEXT NOT NULL,
  owner TEXT NOT NULL,
  total REAL DEFAULT 0,
  status TEXT DEFAULT 'Pending',
  date TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 6. TAX INVOICES
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  invoice_no TEXT UNIQUE NOT NULL,
  order_ref TEXT,
  customer TEXT NOT NULL,
  owner TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  advance_paid REAL DEFAULT 0,
  balance REAL DEFAULT 0,
  status TEXT DEFAULT 'Pending',
  trn TEXT DEFAULT '',
  date TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. PAYMENT RECEIPTS
CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY,
  receipt_no TEXT UNIQUE NOT NULL,
  customer TEXT NOT NULL,
  payment_type TEXT NOT NULL,
  bank_name TEXT NOT NULL,
  ref_no TEXT NOT NULL,
  invoice_ref TEXT,
  amount REAL NOT NULL DEFAULT 0,
  shipping_cost REAL DEFAULT 0,
  status TEXT DEFAULT 'Cleared',
  created_by TEXT NOT NULL,
  tags TEXT,
  notes TEXT,
  date TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8. INVENTORY PRODUCTS
CREATE TABLE IF NOT EXISTS inventory_products (
  id TEXT PRIMARY KEY,
  product_name TEXT NOT NULL,
  product_code TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  selling_price REAL NOT NULL DEFAULT 0,
  purchase_price REAL DEFAULT 0,
  shipping_cost REAL DEFAULT 0,
  stock_quantity INTEGER DEFAULT 0,
  unit TEXT DEFAULT 'PCS',
  low_stock_alert INTEGER DEFAULT 5,
  primary_image TEXT,
  spec_image TEXT,
  description TEXT,
  supplier_id TEXT,
  supplier_contact_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8b. INVENTORY SUPPLIERS
CREATE TABLE IF NOT EXISTS inventory_suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  trn TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 8c. SUPPLIER CONTACT PEOPLE (several per supplier)
CREATE TABLE IF NOT EXISTS inventory_supplier_contacts (
  id TEXT PRIMARY KEY,
  supplier_id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  is_primary INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 9. INVENTORY CATEGORIES
CREATE TABLE IF NOT EXISTS inventory_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 10. DOCUMENT LINE ITEMS (Products attached to Invoices, Receipts, Quotations, Orders)
CREATE TABLE IF NOT EXISTS document_items (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  document_type TEXT NOT NULL,
  item_name TEXT NOT NULL,
  item_code TEXT,
  brand TEXT,
  quantity INTEGER DEFAULT 1,
  price REAL NOT NULL,
  total REAL NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 11. CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  trn TEXT,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 12. CUSTOMER CONTACTS
CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  designation TEXT,
  customer_name TEXT,
  owner TEXT,
  mobile TEXT,
  email TEXT,
  location TEXT,
  address TEXT,
  country TEXT DEFAULT 'United Arab Emirates',
  is_primary INTEGER DEFAULT 0,
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 13. TASKS
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  customer TEXT,
  assigned_to TEXT,
  priority TEXT DEFAULT 'Medium',
  due_date TEXT,
  status TEXT DEFAULT 'Pending',
  data_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 14. SYSTEM SETTINGS (single JSON document, id = 'global')
CREATE TABLE IF NOT EXISTS app_settings (
  id TEXT PRIMARY KEY,
  data_json TEXT NOT NULL,
  updated_by TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
