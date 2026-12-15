/**
 * Al Zaydan International FZE CRM - Cloudflare D1 Backend Worker
 * Database: al-zaydan-crm-db (d4a568fa-8a32-4253-905e-6b2524c503bb)
 * 100% Production Database-First API (Zero Mock Data)
 */
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('*', cors({
  origin: '*',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// ==============================================================
// PASSWORD HASHING & VERIFICATION (Web Crypto SHA-256 + Random Salt)
// ==============================================================
function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return toHex(hashBuffer);
}

async function hashPassword(password) {
  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = toHex(saltBytes);
  const digest = await sha256Hex(`${salt}:${String(password)}`);
  return `${salt}:${digest}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  const parts = String(storedHash).split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actualHex = await sha256Hex(`${salt}:${String(password)}`);
  return actualHex === expectedHex;
}

// ==============================================================
// IDEMPOTENT SCHEMA MIGRATION HELPER
// ==============================================================
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    username TEXT,
    password_hash TEXT NOT NULL DEFAULT '',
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
  )`,
  `CREATE TABLE IF NOT EXISTS leads (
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
  )`,
  `CREATE TABLE IF NOT EXISTS opportunities (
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
  )`,
  `CREATE TABLE IF NOT EXISTS quotations (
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
  )`,
  `CREATE TABLE IF NOT EXISTS sales_orders (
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
  )`,
  `CREATE TABLE IF NOT EXISTS invoices (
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
  )`,
  `CREATE TABLE IF NOT EXISTS receipts (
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
  )`,
  `CREATE TABLE IF NOT EXISTS inventory_products (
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
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS inventory_suppliers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    trn TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS inventory_supplier_contacts (
    id TEXT PRIMARY KEY,
    supplier_id TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT,
    phone TEXT,
    email TEXT,
    notes TEXT,
    is_primary INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS inventory_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS document_items (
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
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    contact_person TEXT,
    email TEXT,
    phone TEXT,
    address TEXT,
    trn TEXT,
    data_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS contacts (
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
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    customer TEXT,
    assigned_to TEXT,
    priority TEXT DEFAULT 'Medium',
    due_date TEXT,
    status TEXT DEFAULT 'Pending',
    data_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    id TEXT PRIMARY KEY,
    data_json TEXT NOT NULL,
    updated_by TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`
];

const ALTER_STATEMENTS = [
  'ALTER TABLE users ADD COLUMN username TEXT',
  "ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE users ADD COLUMN role_tier TEXT NOT NULL DEFAULT 'staff'",
  "ALTER TABLE users ADD COLUMN crm_profile TEXT DEFAULT 'Sales Executive'",
  "ALTER TABLE users ADD COLUMN organizational_position TEXT DEFAULT 'Sales Executive'",
  "ALTER TABLE users ADD COLUMN department TEXT DEFAULT 'Sales & Marketing'",
  "ALTER TABLE users ADD COLUMN reports_to TEXT DEFAULT 'Team Lead'",
  'ALTER TABLE users ADD COLUMN dob TEXT',
  'ALTER TABLE users ADD COLUMN join_date TEXT',
  'ALTER TABLE users ADD COLUMN image TEXT',
  'ALTER TABLE leads ADD COLUMN data_json TEXT',
  'ALTER TABLE opportunities ADD COLUMN data_json TEXT',
  'ALTER TABLE quotations ADD COLUMN data_json TEXT',
  'ALTER TABLE sales_orders ADD COLUMN data_json TEXT',
  'ALTER TABLE invoices ADD COLUMN data_json TEXT',
  'ALTER TABLE receipts ADD COLUMN data_json TEXT',
  'ALTER TABLE customers ADD COLUMN data_json TEXT',
  'ALTER TABLE tasks ADD COLUMN data_json TEXT',
  'ALTER TABLE inventory_products ADD COLUMN shipping_cost REAL DEFAULT 0',
  'ALTER TABLE inventory_products ADD COLUMN supplier_id TEXT',
  'ALTER TABLE inventory_products ADD COLUMN supplier_contact_id TEXT'
];

let schemaReadyPromise = null;

async function ensureSchema(db) {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      for (const sql of SCHEMA_STATEMENTS) {
        await db.prepare(sql).run();
      }
      for (const sql of ALTER_STATEMENTS) {
        try {
          await db.prepare(sql).run();
        } catch {
          // Column already exists
        }
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

// ==============================================================
// FORMATTING HELPERS
// ==============================================================
function parseJsonSafe(raw, fallback = {}) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function sanitizeUserRow(u) {
  if (!u) return null;
  const mobileStr = u.mobile || '';
  const digits = mobileStr.replace(/^\+971\s*/, '');
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    username: u.username || (u.email ? u.email.split('@')[0] : ''),
    role: u.role || 'Sales Executive',
    roleTier: u.role_tier || 'staff',
    crmProfile: u.crm_profile || u.role || 'Sales Executive',
    organizationalPosition: u.organizational_position || u.role || 'Sales Executive',
    designation: u.designation || u.role || 'Sales Executive',
    department: u.department || 'Sales & Marketing',
    reportsTo: u.reports_to || 'Team Lead',
    reportingManager: u.reports_to || 'Team Lead',
    employeeType: u.crm_profile || u.role || 'Sales Executive',
    phone: mobileStr,
    mobile: mobileStr,
    mobileNumber: digits,
    mobilePrefix: '+971',
    dob: u.dob || '',
    joinDate: u.join_date || '',
    image: u.image || null,
    avatar: u.image || null,
    isImage: Boolean(u.image),
    avatarBg: 'bg-[#011635] text-white',
    avatarText: (u.name || 'U')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || 'U',
    status: u.status || 'Active',
    createdAt: u.created_at
  };
}

// ==============================================================
// HEALTH & SCHEMA INIT / CLEAN SEED MIGRATION
// ==============================================================
app.get('/api/health', async (c) => {
  await ensureSchema(c.env.DB);
  return c.json({
    status: 'ok',
    service: 'Al Zaydan CRM Cloudflare D1 API',
    database: 'al-zaydan-crm-db',
    mode: 'production-database-first',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/init-db', async (c) => {
  try {
    schemaReadyPromise = null;
    await ensureSchema(c.env.DB);
    return c.json({
      success: true,
      message: 'Production database schema verified.',
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// Safe production cleanup: deletes ONLY old setup demo seed IDs and ensures real Super Admin exists
app.post('/api/admin/clean-demo-seeds', async (c) => {
  try {
    schemaReadyPromise = null;
    await ensureSchema(c.env.DB);
    const body = await c.req.json().catch(() => ({}));
    const adminEmail = (body.email || 'alzaydan@gmail.com').trim().toLowerCase();
    const adminPassword = String(body.password || 'alzaydan@123').trim();
    const adminName = String(body.name || 'Super Admin').trim();

    // Remove initial sample seed rows only
    await c.env.DB.prepare("DELETE FROM users WHERE id IN ('usr-01', 'usr-02', 'usr-03')").run();
    await c.env.DB.prepare("DELETE FROM customers WHERE id IN ('cust-01', 'cust-02', 'cust-03')").run();
    await c.env.DB.prepare("DELETE FROM inventory_products WHERE id IN ('prod-01', 'prod-02')").run();
    await c.env.DB.prepare("DELETE FROM opportunities WHERE id IN ('opp-01', 'opp-02')").run();
    await c.env.DB.prepare("DELETE FROM invoices WHERE id IN ('inv-01', 'inv-02')").run();
    await c.env.DB.prepare("DELETE FROM receipts WHERE id IN ('rec-01', 'rec-02')").run();
    await c.env.DB.prepare("DELETE FROM document_items WHERE id IN ('item-01', 'item-02')").run();

    // Create or update the real Super Admin account
    const pwHash = await hashPassword(adminPassword);
    const existing = await c.env.DB.prepare('SELECT id FROM users WHERE LOWER(email) = ?').bind(adminEmail).first();

    if (existing) {
      await c.env.DB.prepare(
        `UPDATE users SET name = ?, password_hash = ?, role = ?, role_tier = ?, crm_profile = ?,
         organizational_position = ?, designation = ?, department = ?, reports_to = ?, status = ?
         WHERE id = ?`
      ).bind(
        adminName,
        pwHash,
        'Super Admin',
        'super-admin',
        'Super Admin',
        'Executive / CEO',
        'Chief Executive Officer (CEO)',
        'Executive Management',
        'Board of Directors',
        'Active',
        existing.id
      ).run();
    } else {
      await c.env.DB.prepare(
        `INSERT INTO users (id, name, email, username, password_hash, role, role_tier, crm_profile, organizational_position, designation, department, reports_to, mobile, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        'usr-super-admin',
        adminName,
        adminEmail,
        'superadmin',
        pwHash,
        'Super Admin',
        'super-admin',
        'Super Admin',
        'Executive / CEO',
        'Chief Executive Officer (CEO)',
        'Executive Management',
        'Board of Directors',
        '+971 50 000 0000',
        'Active'
      ).run();
    }

    return c.json({
      success: true,
      message: `Demo seed records cleared and Super Admin (${adminEmail}) configured in D1.`,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ==============================================================
// 1. AUTHENTICATION ENDPOINTS
// ==============================================================
app.post('/api/auth/login', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const body = await c.req.json();
    const identifier = String(body.identifier || body.email || '').trim().toLowerCase();
    const password = String(body.password || '').trim();

    if (!identifier || !password) {
      return c.json({ success: false, error: 'Please enter both email/username and password' }, 400);
    }

    const row = await c.env.DB.prepare(
      'SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1'
    ).bind(identifier, identifier).first();

    if (!row) {
      return c.json({ success: false, error: 'Invalid credentials. Check your company email and password.' }, 401);
    }

    if ((row.status || 'Active').toLowerCase() !== 'active') {
      return c.json({ success: false, error: 'Account is inactive. Contact your Super Admin.' }, 403);
    }

    const valid = await verifyPassword(password, row.password_hash);
    if (!valid) {
      return c.json({ success: false, error: 'Invalid credentials. Check your company email and password.' }, 401);
    }

    return c.json({
      success: true,
      user: sanitizeUserRow(row)
    });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

app.get('/api/auth/session/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    const row = await c.env.DB.prepare(
      'SELECT * FROM users WHERE id = ? OR LOWER(email) = LOWER(?) LIMIT 1'
    ).bind(id, id).first();

    if (!row || (row.status || 'Active').toLowerCase() !== 'active') {
      return c.json({ success: false, error: 'Session invalid' }, 401);
    }

    return c.json({ success: true, user: sanitizeUserRow(row) });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ==============================================================
// 2. USERS & EMPLOYEES DIRECTORY ENDPOINTS
// ==============================================================
app.get('/api/users', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM users ORDER BY created_at DESC, name ASC').all();
    return c.json((results || []).map(sanitizeUserRow));
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/users', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const cleanEmail = String(b.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return c.json({ error: 'Email is required' }, 400);
    }

    const rawId = b.id !== undefined && b.id !== null ? String(b.id).trim() : '';
    const existingById = rawId
      ? await c.env.DB.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').bind(rawId).first()
      : null;
    const existingByEmail = await c.env.DB.prepare(
      'SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1'
    ).bind(cleanEmail).first();

    if (existingById && existingByEmail && existingByEmail.id !== existingById.id) {
      return c.json({ error: 'Another user already uses this email address.' }, 409);
    }
    if (!existingById && existingByEmail && b.isNew) {
      return c.json({ error: 'A user with this email address already exists.' }, 409);
    }

    const existing = existingById || existingByEmail || null;
    const id = existing ? existing.id : (rawId || `usr-${Date.now()}`);

    const rawPassword = b.password !== undefined && b.password !== null ? String(b.password).trim() : '';
    let passwordHash = existing ? existing.password_hash : '';
    if (rawPassword.length > 0) {
      if (rawPassword.length < 4) {
        return c.json({ error: 'Password must be at least 4 characters.' }, 400);
      }
      passwordHash = await hashPassword(rawPassword);
    } else if (!passwordHash) {
      // New user without explicit password must fail cleanly instead of guessing a bypass password
      return c.json({ error: 'Password is required when creating a new user' }, 400);
    }

    const mobile = b.phone || b.mobile || (b.mobileNumber ? `${b.mobilePrefix || '+971'} ${b.mobileNumber}` : '');
    const username = String(b.username || cleanEmail.split('@')[0]).trim().toLowerCase();
    const roleTier = b.roleTier || b.role_tier || existing?.role_tier || 'staff';
    const role = b.role || b.crmProfile || b.designation || existing?.role || 'Sales Executive';
    const crmProfile = b.crmProfile || b.crm_profile || role;
    const orgPos = b.organizationalPosition || b.organizational_position || role;
    const designation = b.designation || b.position || role;
    const department = b.department || existing?.department || 'Sales & Marketing';
    const reportsTo = b.reportsTo || b.reportingManager || b.reports_to || existing?.reports_to || 'Team Lead';
    const image = b.image !== undefined ? b.image : (b.avatar !== undefined ? b.avatar : (existing?.image || null));

    if (existing) {
      await c.env.DB.prepare(
        `UPDATE users SET name = ?, email = ?, username = ?, password_hash = ?, role = ?, role_tier = ?,
         crm_profile = ?, organizational_position = ?, designation = ?, department = ?, reports_to = ?,
         mobile = ?, dob = ?, join_date = ?, image = ?, status = ?
         WHERE id = ?`
      ).bind(
        b.name || existing.name,
        cleanEmail,
        username,
        passwordHash,
        role,
        roleTier,
        crmProfile,
        orgPos,
        designation,
        department,
        reportsTo,
        mobile,
        b.dob || existing.dob || '',
        b.joinDate || existing.join_date || '',
        image,
        b.status || existing.status || 'Active',
        id
      ).run();
    } else {
      await c.env.DB.prepare(
        `INSERT INTO users (id, name, email, username, password_hash, role, role_tier, crm_profile, organizational_position, designation, department, reports_to, mobile, dob, join_date, image, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        id,
        b.name || 'Employee',
        cleanEmail,
        username,
        passwordHash,
        role,
        roleTier,
        crmProfile,
        orgPos,
        designation,
        department,
        reportsTo,
        mobile,
        b.dob || '',
        b.joinDate || '',
        image,
        b.status || 'Active'
      ).run();
    }

    const updatedRow = await c.env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
    return c.json({ success: true, id, user: sanitizeUserRow(updatedRow) });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/users/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM users WHERE id = ? OR LOWER(email) = LOWER(?)').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 3. OPPORTUNITIES PIPELINE ENDPOINTS
// ==============================================================
app.get('/api/opportunities', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM opportunities ORDER BY created_at DESC').all();
    const formatted = (results || []).map((row) => {
      const extra = parseJsonSafe(row.data_json, {});
      return {
        ...extra,
        id: row.id,
        code: row.code,
        opportunityNumber: extra.opportunityNumber || row.code,
        title: row.title,
        name: extra.name || row.title,
        opportunityTitle: extra.opportunityTitle || row.title,
        customer: row.customer,
        customerName: extra.customerName || row.customer,
        owner: row.owner,
        opportunityOwner: extra.opportunityOwner || row.owner,
        stage: row.stage,
        winProbability: row.win_probability,
        probability: row.win_probability,
        rawAmount: row.amount,
        amount: extra.amount || row.amount,
        closeDate: row.close_date,
        date: row.date,
        oppDate: extra.oppDate || row.date,
        status: row.status
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/opportunities', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `opp-${Date.now()}`);
    const code = b.code || b.opportunityNumber || `CTEQ#${Date.now()}`;
    const title = b.title || b.opportunityTitle || b.name || 'Opportunity';
    const customer = b.customer || b.customerName || 'Customer';
    const owner = b.owner || b.opportunityOwner || 'Super Admin';
    const amt = parseFloat(String(b.rawAmount ?? b.amount ?? 0).replace(/[^0-9.]/g, '')) || 0;
    const prob = Number(b.winProbability ?? b.win_probability ?? b.probability ?? 10);

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO opportunities (id, code, title, customer, owner, stage, win_probability, amount, close_date, date, status, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      code,
      title,
      customer,
      owner,
      b.stage || 'Enquiry',
      prob,
      amt,
      b.closeDate || b.close_date || '',
      b.date || b.oppDate || b.opportunityDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      b.status || 'Open',
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id, code });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/opportunities/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM opportunities WHERE id = ? OR code = ?').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 4. PAYMENT RECEIPTS ENDPOINTS
// ==============================================================
app.get('/api/receipts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results: receipts } = await c.env.DB.prepare('SELECT * FROM receipts ORDER BY created_at DESC').all();
    const { results: items } = await c.env.DB.prepare('SELECT * FROM document_items WHERE document_type = "RECEIPT"').all();

    const itemsMap = {};
    (items || []).forEach((it) => {
      if (!itemsMap[it.document_id]) itemsMap[it.document_id] = [];
      itemsMap[it.document_id].push({
        id: it.id,
        itemName: it.item_name,
        itemCode: it.item_code,
        brand: it.brand,
        quantity: it.quantity,
        price: it.price,
        total: it.total
      });
    });

    const enriched = (receipts || []).map((r) => {
      const extra = parseJsonSafe(r.data_json, {});
      const dbItems = itemsMap[r.receipt_no] || itemsMap[r.id] || [];
      return {
        ...extra,
        id: r.id,
        receiptNo: r.receipt_no,
        customer: r.customer,
        type: r.payment_type,
        bankName: r.bank_name,
        refNo: r.ref_no,
        invoiceRef: r.invoice_ref,
        createdBy: r.created_by,
        shippingCost: r.shipping_cost,
        tags: r.tags,
        notes: r.notes,
        date: r.date,
        status: r.status,
        rawAmount: r.amount,
        amount: `AED ${Number(r.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        products: dbItems.length > 0 ? dbItems : (extra.products || [])
      };
    });

    return c.json(enriched);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/receipts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `rec-${Date.now()}`);
    const receiptNo = b.receiptNo || b.receipt_no || `CTRV#${Date.now()}`;

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO receipts (id, receipt_no, customer, payment_type, bank_name, ref_no, invoice_ref, amount, shipping_cost, status, created_by, tags, notes, date, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      receiptNo,
      b.customer || 'Customer',
      b.type || b.payment_type || 'Cash',
      b.bankName || b.bank_name || 'Cash Counter',
      b.refNo || b.ref_no || `CASH-REC-${Date.now()}`,
      b.invoiceRef || b.invoice_ref || '',
      parseFloat(String(b.rawAmount ?? b.amount ?? '0').replace(/[^0-9.]/g, '')) || 0,
      parseFloat(String(b.shippingCost || '0').replace(/[^0-9.]/g, '')) || 0,
      b.status || 'Cleared',
      b.createdBy || b.created_by || 'Super Admin',
      b.tags || '',
      b.notes || '',
      b.date || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      JSON.stringify(b)
    ).run();

    if (b.products && Array.isArray(b.products)) {
      await c.env.DB.prepare('DELETE FROM document_items WHERE document_id = ? AND document_type = "RECEIPT"').bind(receiptNo).run();
      for (const item of b.products) {
        await c.env.DB.prepare(
          'INSERT INTO document_items (id, document_id, document_type, item_name, item_code, brand, quantity, price, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          `item-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          receiptNo,
          'RECEIPT',
          item.itemName || item.item_name || 'Product',
          item.itemCode || item.item_code || '',
          item.brand || '',
          Number(item.quantity || 1),
          Number(item.price || 0),
          Number(item.total || 0)
        ).run();
      }
    }

    return c.json({ success: true, id, receiptNo });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/receipts/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM receipts WHERE id = ? OR receipt_no = ?').bind(id, id).run();
    await c.env.DB.prepare('DELETE FROM document_items WHERE document_id = ?').bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 5. INVENTORY PRODUCTS & CATEGORIES ENDPOINTS
// ==============================================================
app.get('/api/inventory', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM inventory_products ORDER BY created_at DESC, product_name ASC').all();
    const formatted = (results || []).map((p) => {
      const qty = Number(p.stock_quantity || 0);
      const minStock = Number(p.low_stock_alert || 5);
      let status = 'In Stock';
      if (qty <= 0) status = 'Out of Stock';
      else if (qty <= minStock) status = 'Low Stock';
      return {
        id: p.id,
        product_name: p.product_name,
        name: p.product_name,
        product_code: p.product_code,
        code: p.product_code,
        category_id: p.category || 'general',
        category: p.category || 'general',
        selling_price: Number(p.selling_price || 0),
        sellingPrice: Number(p.selling_price || 0),
        purchase_price: Number(p.purchase_price || 0),
        purchasePrice: Number(p.purchase_price || 0),
        shipping_cost: Number(p.shipping_cost || 0),
        shippingCost: Number(p.shipping_cost || 0),
        quantity: qty,
        stock: qty,
        unit: p.unit || 'PCS',
        min_stock: minStock,
        lowStockAlert: minStock,
        product_image: p.primary_image || '',
        image1: p.primary_image || '',
        product_image2: p.spec_image || '',
        image2: p.spec_image || '',
        description: p.description || '',
        supplier_id: p.supplier_id || '',
        supplier_contact_id: p.supplier_contact_id || '',
        status,
        created_at: p.created_at
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/inventory', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `prod-${Date.now()}`);
    const code = b.product_code || b.code || `PRD-${Date.now().toString().slice(-6)}`;
    const name = b.product_name || b.name || 'Product';

    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO inventory_products
       (id, product_name, product_code, category, selling_price, purchase_price, shipping_cost, stock_quantity, unit, low_stock_alert, primary_image, spec_image, description, supplier_id, supplier_contact_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      name,
      code,
      b.category_id || b.category || 'general',
      Number(b.selling_price ?? b.sellingPrice ?? 0),
      Number(b.purchase_price ?? b.purchasePrice ?? 0),
      Number(b.shipping_cost ?? b.shippingCost ?? 0),
      Number(b.quantity ?? b.stock ?? b.stock_quantity ?? 0),
      b.unit || 'PCS',
      Number(b.min_stock ?? b.lowStockAlert ?? b.low_stock_alert ?? 5),
      b.product_image || b.image1 || b.primary_image || '',
      b.product_image2 || b.image2 || b.spec_image || '',
      b.description || '',
      b.supplier_id || '',
      b.supplier_contact_id || ''
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/inventory/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM inventory_products WHERE id = ? OR product_code = ?').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/inventory-categories', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM inventory_categories ORDER BY name ASC').all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/inventory-categories', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || String(b.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_'));
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO inventory_categories (id, name, code) VALUES (?, ?, ?)'
    ).bind(id, b.name || id, b.code || id.slice(0, 3).toUpperCase()).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/inventory-suppliers', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM inventory_suppliers ORDER BY name ASC').all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/inventory-suppliers', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const name = String(b.name || '').trim();
    if (!name) return c.json({ error: 'Supplier name is required' }, 400);
    const id = String(b.id || `sup-${Date.now()}`);
    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO inventory_suppliers
       (id, name, contact_person, phone, email, address, trn, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      name,
      b.contact_person || '',
      b.phone || '',
      b.email || '',
      b.address || '',
      b.trn || '',
      b.notes || ''
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/inventory-suppliers/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM inventory_suppliers WHERE id = ?').bind(id).run();
    await c.env.DB.prepare('DELETE FROM inventory_supplier_contacts WHERE supplier_id = ?').bind(id).run();
    await c.env.DB.prepare("UPDATE inventory_products SET supplier_id = '', supplier_contact_id = '' WHERE supplier_id = ?").bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/inventory-supplier-contacts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM inventory_supplier_contacts ORDER BY is_primary DESC, name ASC'
    ).all();
    return c.json(results || []);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/inventory-supplier-contacts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const name = String(b.name || '').trim();
    const supplierId = String(b.supplier_id || '').trim();
    if (!name) return c.json({ error: 'Contact name is required' }, 400);
    if (!supplierId) return c.json({ error: 'Supplier is required' }, 400);
    const id = String(b.id || `scon-${Date.now()}`);
    await c.env.DB.prepare(
      `INSERT OR REPLACE INTO inventory_supplier_contacts
       (id, supplier_id, name, role, phone, email, notes, is_primary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      supplierId,
      name,
      b.role || '',
      b.phone || '',
      b.email || '',
      b.notes || '',
      b.is_primary ? 1 : 0
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/inventory-supplier-contacts/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM inventory_supplier_contacts WHERE id = ?').bind(id).run();
    await c.env.DB.prepare("UPDATE inventory_products SET supplier_contact_id = '' WHERE supplier_contact_id = ?").bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 6. TAX INVOICES ENDPOINTS
// ==============================================================
app.get('/api/invoices', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM invoices ORDER BY created_at DESC').all();
    const formatted = (results || []).map((inv) => {
      const extra = parseJsonSafe(inv.data_json, {});
      return {
        ...extra,
        id: inv.id,
        invoiceNo: inv.invoice_no,
        invoiceNumber: extra.invoiceNumber || inv.invoice_no,
        orderRef: inv.order_ref,
        customer: inv.customer,
        owner: inv.owner,
        trn: inv.trn,
        date: inv.date,
        status: inv.status,
        advancePaid: inv.advance_paid,
        rawAmount: inv.amount,
        amount: `AED ${Number(inv.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        paid: `AED ${Number(inv.advance_paid).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        balance: `AED ${Number(inv.balance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/invoices', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `inv-${Date.now()}`);
    const invoiceNo = b.invoiceNo || b.invoiceNumber || b.invoice_no || `CTINV#${Date.now()}`;
    const amt = parseFloat(String(b.rawAmount ?? b.amount ?? 0).replace(/[^0-9.]/g, '')) || 0;
    const adv = parseFloat(String(b.advancePaid ?? b.paid ?? b.advance_paid ?? 0).replace(/[^0-9.]/g, '')) || 0;
    const bal = Math.max(0, amt - adv);

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO invoices (id, invoice_no, order_ref, customer, owner, amount, advance_paid, balance, status, trn, date, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      invoiceNo,
      b.orderRef || b.orderNo || b.order_ref || '',
      b.customer || 'Customer',
      b.owner || 'Super Admin',
      amt,
      adv,
      bal,
      b.status || 'Pending',
      b.trn || '',
      b.date || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      JSON.stringify(b)
    ).run();

    return c.json({ success: true, id, invoiceNo });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/invoices/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM invoices WHERE id = ? OR invoice_no = ?').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 7. QUOTATIONS / COMMERCIAL OFFERS ENDPOINTS
// ==============================================================
app.get('/api/quotations', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM quotations ORDER BY created_at DESC').all();
    const formatted = (results || []).map((q) => {
      const extra = parseJsonSafe(q.data_json, {});
      return {
        ...extra,
        id: q.id,
        quotationNo: q.quotation_no,
        quotationNumber: extra.quotationNumber || q.quotation_no,
        opportunityRef: q.opportunity_ref,
        customer: q.customer,
        owner: q.owner,
        subtotal: q.subtotal,
        vat: extra.vat || q.vat,
        total: extra.total || q.total,
        status: q.status,
        date: q.date
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/quotations', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `quot-${Date.now()}`);
    const quotNo = b.quotationNo || b.quotationNumber || b.quotation_no || `CTSQ#${Date.now()}`;
    const sub = parseFloat(String(b.rawAmount ?? b.subtotal ?? b.amount ?? 0).replace(/[^0-9.]/g, '')) || 0;
    const vat = parseFloat(String(b.vat ?? 0).replace(/[^0-9.]/g, '')) || 0;
    const tot = parseFloat(String(b.total ?? sub + vat).replace(/[^0-9.]/g, '')) || 0;

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO quotations (id, quotation_no, opportunity_ref, customer, owner, subtotal, vat, total, status, date, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      quotNo,
      b.opportunityRef || b.opportunityCode || b.opportunity_ref || '',
      b.customer || b.customerName || 'Customer',
      b.owner || 'Super Admin',
      sub,
      vat,
      tot,
      b.status || 'Pending',
      b.date || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id, quotationNo: quotNo });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/quotations/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM quotations WHERE id = ? OR quotation_no = ?').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 8. SALES ORDERS ENDPOINTS
// ==============================================================
app.get('/api/orders', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM sales_orders ORDER BY created_at DESC').all();
    const formatted = (results || []).map((o) => {
      const extra = parseJsonSafe(o.data_json, {});
      return {
        ...extra,
        id: o.id,
        orderNo: o.order_no,
        orderNumber: extra.orderNumber || o.order_no,
        quotationRef: o.quotation_ref,
        customer: o.customer,
        owner: o.owner,
        total: extra.total || o.total,
        status: o.status,
        date: o.date
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/orders', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `ord-${Date.now()}`);
    const ordNo = b.orderNo || b.orderNumber || b.order_no || `CTSO#${Date.now()}`;
    const tot = parseFloat(String(b.rawAmount ?? b.total ?? b.amount ?? 0).replace(/[^0-9.]/g, '')) || 0;

    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO sales_orders (id, order_no, quotation_ref, customer, owner, total, status, date, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      ordNo,
      b.quotationRef || b.commercialOfferNumber || b.quotation_ref || '',
      b.customer || b.customerName || 'Customer',
      b.owner || b.orderOwner || 'Super Admin',
      tot,
      b.status || b.orderStatus || 'Pending',
      b.date || b.orderDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id, orderNo: ordNo });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/orders/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM sales_orders WHERE id = ? OR order_no = ?').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 9. LEADS ENDPOINTS
// ==============================================================
app.get('/api/leads', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    const formatted = (results || []).map((l) => {
      const extra = parseJsonSafe(l.data_json, {});
      return {
        ...extra,
        id: l.id,
        name: extra.name || l.lead_name,
        company: extra.company || l.company_name,
        email: extra.email || l.contact_email,
        phone: extra.phone || l.contact_phone,
        source: extra.source || l.source,
        assignedTo: extra.assignedTo || l.assigned_to,
        status: extra.status || l.status,
        notes: extra.notes || l.notes
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/leads', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `lead-${Date.now()}`);
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO leads (id, lead_name, company_name, contact_email, contact_phone, source, assigned_to, status, notes, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      b.name || b.lead_name || 'Lead',
      b.company || b.company_name || '',
      b.email || b.contact_email || '',
      b.phone || b.mobile || b.contact_phone || '',
      b.source || 'Inbound Direct',
      b.assignedTo || b.owner || b.assigned_to || '',
      b.status || 'Pending',
      b.notes || '',
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/leads/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM leads WHERE id = ?').bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 10. TASKS ENDPOINTS
// ==============================================================
app.get('/api/tasks', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all();
    const formatted = (results || []).map((t) => {
      const extra = parseJsonSafe(t.data_json, {});
      return {
        ...extra,
        id: t.id,
        title: extra.title || t.title,
        customer: extra.customer || t.customer,
        assignedTo: extra.assignedTo || t.assigned_to,
        priority: extra.priority || t.priority,
        dueDate: extra.dueDate || t.due_date,
        status: extra.status || t.status
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/tasks', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `task-${Date.now()}`);
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO tasks (id, title, customer, assigned_to, priority, due_date, status, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      b.title || 'Follow up task',
      b.customer || '',
      b.assignedTo || b.assignee || b.assigned_to || '',
      b.priority || 'Medium',
      b.dueDate || b.due_date || '',
      b.status || 'Pending',
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/tasks/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM tasks WHERE id = ?').bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// 11. CUSTOMERS & CONTACTS ENDPOINTS
// ==============================================================
app.get('/api/customers', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM customers ORDER BY created_at DESC, name ASC').all();
    const formatted = (results || []).map((row) => {
      const extra = parseJsonSafe(row.data_json, {});
      return {
        ...extra,
        id: row.id,
        name: extra.name || row.name,
        primaryContact: extra.primaryContact || row.contact_person || 'General Representative',
        email: extra.email || row.email || '',
        phone: extra.phone || row.phone || '',
        address: extra.address || row.address || '',
        trn: extra.trn || row.trn || ''
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/customers', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `cust-${Date.now()}`);
    await c.env.DB.prepare(
      // Upsert that keeps the original created_at, so editing a customer does not move it in the list
      `INSERT INTO customers (id, name, contact_person, email, phone, address, trn, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name, contact_person = excluded.contact_person, email = excluded.email,
         phone = excluded.phone, address = excluded.address, trn = excluded.trn, data_json = excluded.data_json`
    ).bind(
      id,
      b.name || 'Customer',
      b.primaryContact || b.contact_person || 'General Representative',
      b.email || '',
      b.phone || b.contactPhone || '',
      b.address || '',
      b.trn || '',
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/customers/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM customers WHERE id = ? OR LOWER(name) = LOWER(?)').bind(id, id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.get('/api/contacts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const { results } = await c.env.DB.prepare('SELECT * FROM contacts ORDER BY created_at DESC, name ASC').all();
    const formatted = (results || []).map((row) => {
      const extra = parseJsonSafe(row.data_json, {});
      return {
        ...extra,
        id: row.id,
        name: extra.name || row.name,
        designation: extra.designation || row.designation || '',
        customerName: extra.customerName || row.customer_name || '',
        owner: extra.owner || row.owner || '',
        mobile: extra.mobile || row.mobile || '',
        email: extra.email || row.email || '',
        location: extra.location || row.location || '',
        address: extra.address || row.address || '',
        country: extra.country || row.country || 'United Arab Emirates',
        isPrimary: Boolean(row.is_primary)
      };
    });
    return c.json(formatted);
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.post('/api/contacts', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const b = await c.req.json();
    const id = String(b.id || `cont-${Date.now()}`);
    await c.env.DB.prepare(
      'INSERT OR REPLACE INTO contacts (id, name, designation, customer_name, owner, mobile, email, location, address, country, is_primary, data_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      b.name || 'Contact',
      b.designation || '',
      b.customerName || '',
      b.owner || '',
      b.mobile || '',
      b.email || '',
      b.location || '',
      b.address || '',
      b.country || 'United Arab Emirates',
      b.isPrimary ? 1 : 0,
      JSON.stringify(b)
    ).run();
    return c.json({ success: true, id });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

app.delete('/api/contacts/:id', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const id = decodeURIComponent(c.req.param('id'));
    await c.env.DB.prepare('DELETE FROM contacts WHERE id = ?').bind(id).run();
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

// ==============================================================
// SYSTEM SETTINGS (company profile, fiscal, RBAC, notifications)
// Stored as one JSON document under id 'global'.
// ==============================================================
const SETTINGS_SECTIONS = ['general', 'fiscal', 'permissions', 'security'];

app.get('/api/settings', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const row = await c.env.DB.prepare(
      'SELECT data_json, updated_by, updated_at FROM app_settings WHERE id = ?'
    ).bind('global').first();
    if (!row) return c.json({ success: true, settings: null });
    let settings = null;
    try { settings = JSON.parse(row.data_json); } catch { settings = null; }
    return c.json({ success: true, settings, updatedBy: row.updated_by, updatedAt: row.updated_at });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

app.put('/api/settings', async (c) => {
  try {
    await ensureSchema(c.env.DB);
    const body = await c.req.json().catch(() => null);
    const incoming = body?.settings;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      return c.json({ success: false, error: 'settings object is required' }, 400);
    }
    const settings = {};
    for (const key of SETTINGS_SECTIONS) {
      const section = incoming[key];
      if (section && typeof section === 'object' && !Array.isArray(section)) settings[key] = section;
    }
    const vat = parseFloat(settings.fiscal?.vatRate);
    if (settings.fiscal && (!Number.isFinite(vat) || vat < 0 || vat > 100)) {
      return c.json({ success: false, error: 'VAT rate must be a number between 0 and 100' }, 400);
    }
    const json = JSON.stringify(settings);
    if (json.length > 100000) {
      return c.json({ success: false, error: 'settings payload too large' }, 413);
    }
    const updatedBy = typeof body.updatedBy === 'string' ? body.updatedBy.slice(0, 200) : null;
    await c.env.DB.prepare(
      `INSERT INTO app_settings (id, data_json, updated_by, updated_at)
       VALUES ('global', ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(id) DO UPDATE SET data_json = excluded.data_json,
         updated_by = excluded.updated_by, updated_at = CURRENT_TIMESTAMP`
    ).bind(json, updatedBy).run();
    return c.json({ success: true, settings });
  } catch (err) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

export default app;
