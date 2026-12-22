// Order Date filter values:
//   'all' | 'today' | 'this-month' | 'last-month' | 'custom' | 'YYYY-MM' (a specific month)
export const ALL_ORDER_DATES = 'all';
export const CUSTOM_ORDER_DATE = 'custom';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const pad = (n) => String(n).padStart(2, '0');
const toDayKey = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

/**
 * Convert DD-MM-YYYY, DD/MM/YYYY or YYYY-MM-DD (with or without a trailing time)
 * to a 'YYYY-MM-DD' key. Returns '' when the value is not a real calendar date.
 */
export function toOrderDayKey(value) {
  const text = String(value ?? '').trim();
  let y, m, d;
  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?!\d)/);
  if (match) {
    [y, m, d] = match.slice(1).map(Number);
  } else {
    match = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?!\d)/);
    if (!match) return '';
    [d, m, y] = match.slice(1).map(Number);
  }
  const check = new Date(y, m - 1, d);
  if (check.getFullYear() !== y || check.getMonth() !== m - 1 || check.getDate() !== d) return '';
  return toDayKey(y, m, d);
}

/** Months that contain at least one order, newest first: [{ value: '2026-11', label: 'November 2026' }] */
export function getOrderMonthOptions(orders, selected = '') {
  const months = new Set();
  (Array.isArray(orders) ? orders : []).forEach((order) => {
    const key = toOrderDayKey(order?.orderDate);
    if (key) months.add(key.slice(0, 7));
  });
  // Keep the chosen month listed even if its last order was just deleted
  if (/^\d{4}-\d{2}$/.test(selected)) months.add(selected);
  return [...months].sort().reverse().map((value) => {
    const [y, m] = value.split('-');
    return { value, label: `${MONTH_NAMES[Number(m) - 1]} ${y}` };
  });
}

/** True when an order date passes the selected filter. 'custom' with no day picked shows everything. */
export function matchesOrderDateFilter(orderDate, filter, customDate = '', now = new Date()) {
  if (filter === ALL_ORDER_DATES) return true;
  if (filter === CUSTOM_ORDER_DATE && !customDate) return true;

  const key = toOrderDayKey(orderDate);
  if (!key) return false;

  const today = toDayKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  if (filter === CUSTOM_ORDER_DATE) return key === customDate;
  if (filter === 'today') return key === today;
  if (filter === 'this-month') return key.slice(0, 7) === today.slice(0, 7);
  if (filter === 'last-month') {
    const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return key.slice(0, 7) === toDayKey(last.getFullYear(), last.getMonth() + 1, 1).slice(0, 7);
  }
  return key.slice(0, 7) === filter;
}
