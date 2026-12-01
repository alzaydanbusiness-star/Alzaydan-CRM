// Normalizer ensuring every opportunity has all expected fields regardless of how/where it was saved
export const normalizeOpportunity = (item) => {
  if (!item || typeof item !== 'object') return null;
  const owner = item.owner || item.opportunityOwner || item.salesRep || item.assignedTo || 'Al Zaydan';
  const name = item.name || item.title || item.opportunityTitle || 'Commercial Opportunity';
  const code = item.code || item.opportunityNumber || (typeof item.id === 'string' && item.id.startsWith('OPP-') ? item.id : `CTEQ#${item.id || 7539}`);
  const customer = item.customer || item.customerName || item.client || 'Enterprise Customer';
  const stage = item.stage || 'Enquiry';
  const probability = Number(item.probability ?? item.winProbability ?? 10);
  const rating = item.rating || 'COLD';
  const classification = item.classification || 'A - Enterprise';
  const bizType = item.bizType || item.businessOpportunity || 'New Business';
  const campaign = item.campaign || 'Direct Inbound';
  const oppDate = item.oppDate || item.date || item.opportunityDate || '16-11-2026';
  const assignedDate = item.assignedDate || item.oppDate || item.date || '16-11-2026';
  const lastActivity = item.lastActivity || oppDate;
  const lastActivityDays = item.lastActivityDays || 'Today';
  const closeDate = item.closeDate || item.expectedClose || '28-11-2026';
  const status = item.status || 'Open';
  const amount = item.amount || item.value || (item.numericValue ? `AED ${Number(item.numericValue).toLocaleString()}` : 'AED 0');
  const ownerAvatarBg = item.ownerAvatarBg || 'bg-[#011635] text-white';

  return {
    ...item,
    id: item.id || Date.now(),
    code,
    opportunityNumber: item.opportunityNumber || code,
    owner,
    opportunityOwner: item.opportunityOwner || owner,
    salesRep: item.salesRep || owner,
    name,
    title: item.title || name,
    customer,
    customerName: item.customerName || customer,
    client: item.client || customer,
    oppDate,
    assignedDate,
    lastActivity,
    lastActivityDays,
    closeDate,
    stage,
    probability,
    winProbability: item.winProbability ?? probability,
    rating,
    classification,
    bizType,
    campaign,
    amount,
    status,
    ownerAvatarBg
  };
};

/**
 * Generate the next unique sequential document number from existing records (e.g. CTSQ#4341)
 */
export function getNextDocumentSequence(items, prefix, startNumber, numberFields = []) {
  let maxNum = startNumber - 1;
  (Array.isArray(items) ? items : []).forEach((item) => {
    for (const field of numberFields) {
      const val = item?.[field];
      if (!val) continue;
      const match = String(val).match(/\d+/);
      if (match) {
        const parsed = parseInt(match[0], 10);
        if (parsed > maxNum) maxNum = parsed;
      }
    }
  });
  return `${prefix}${maxNum + 1}`;
}

/**
 * Build a normalized Customer record from Lead form / conversion fields without overwriting existing code/ID
 */
export function buildCustomerRecordFromLead({
  customerName,
  contactName,
  phone,
  email,
  location,
  website,
  owner,
  date,
  existingCustomers = [],
  extra = {}
}) {
  const resolvedName = String(customerName || contactName || '').trim();
  if (!resolvedName) return null;

  const list = Array.isArray(existingCustomers) ? existingCustomers : [];
  const existing = list.find(
    (c) => String(c?.name || c?.company || '').trim().toLowerCase() === resolvedName.toLowerCase()
  );

  const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
  const nextCode = getNextDocumentSequence(list, 'AZ-CUST-', 101, ['code']);
  const cleanDate = date || todayStr;
  const cleanLocation = String(location || '').trim() || existing?.location || 'Dubai, UAE';
  const cleanPhone = String(phone || '').trim() || existing?.phone || '+971 50 123 4567';
  const cleanEmail = String(email || '').trim() || existing?.email || 'info@client.ae';
  const cleanContact = String(contactName || '').trim() || existing?.primaryContact || resolvedName;

  return {
    ...(existing || {}),
    ...extra,
    id: existing?.id || `cust-${Date.now()}`,
    code: existing?.code || nextCode,
    date: existing?.date || cleanDate,
    name: resolvedName,
    company: resolvedName,
    customerName: resolvedName,
    type: extra.type || existing?.type || 'Customer',
    owner: String(owner || existing?.owner || 'Super Admin').replace(' (EMPLOYEE)', ''),
    ownerAvatarBg: existing?.ownerAvatarBg || 'bg-[#011635] text-white',
    phone: cleanPhone,
    email: cleanEmail,
    location: cleanLocation,
    address: cleanLocation,
    website: String(website || existing?.website || '').trim(),
    primaryContact: cleanContact,
    contactPerson: cleanContact,
    contactPhone: cleanPhone,
    contactEmail: cleanEmail,
    status: existing?.status || 'Active',
    lastEnquiry: cleanDate,
    openEnquiries: existing?.openEnquiries || '1 Enquiry',
    lastOrder: existing?.lastOrder || 'N/A',
    outstanding: existing?.outstanding || 'AED 0.00'
  };
}
