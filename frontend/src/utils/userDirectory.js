// Al Zaydan CRM - Production User & Directory Synchronization Service
// 100% Database-First (Cloudflare D1) - Zero Mock Users
import { fetchUsersFromApi, saveUserToApi, deleteUserFromApi } from '../api/crmApi';

export const CANONICAL_SYSTEM_USERS = [];

let memoryUsersCache = [];

function stripSensitiveFields(user) {
  if (!user || typeof user !== 'object') return user;
  const { password: _pw, ...safe } = user;
  return safe;
}

/**
 * Resize and compress an uploaded profile image so it stays compact for D1 storage
 */
export function compressImageDataUrl(file, maxSize = 420, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      reject(new Error('Please select a valid image file'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result;
      if (!rawDataUrl || typeof rawDataUrl !== 'string') {
        reject(new Error('Invalid image file'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Failed to decode image file'));
      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width || maxSize;
          const height = img.naturalHeight || img.height || maxSize;
          const scale = Math.min(1, maxSize / Math.max(width, height));
          const targetW = Math.max(1, Math.round(width * scale));
          const targetH = Math.max(1, Math.round(height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function getDeletedUserIdentifiers() {
  return [];
}

export async function deleteStoredUser(id, email) {
  const target = id || email;
  if (target) {
    await deleteUserFromApi(target);
  }
  const emailClean = email ? String(email).toLowerCase().trim() : null;
  const idMatch = id !== undefined && id !== null ? String(id) : null;
  memoryUsersCache = memoryUsersCache.filter((u) => {
    if (idMatch && String(u.id) === idMatch) return false;
    if (emailClean && (u.email || '').toLowerCase().trim() === emailClean) return false;
    return true;
  });
  saveStoredUsers(memoryUsersCache);
  return memoryUsersCache;
}

export function unDeleteUser() {
  // No-op in D1-backed mode
}

/**
 * Update in-memory users list, keep current logged-in session synced, and notify listeners
 */
export function saveStoredUsers(users) {
  if (!Array.isArray(users)) return;
  const sanitizedUsers = users.map(stripSensitiveFields);
  memoryUsersCache = sanitizedUsers;

  try {
    const rawCurrent = localStorage.getItem('alzaydan_current_user');
    if (rawCurrent) {
      const storedCurrent = JSON.parse(rawCurrent);
      const currentEmail = (storedCurrent?.email || '').toLowerCase().trim();
      const matched = sanitizedUsers.find(
        (u) =>
          (storedCurrent?.id && String(u.id) === String(storedCurrent.id)) ||
          (u.email && u.email.toLowerCase().trim() === currentEmail)
      );

      if (matched) {
        const updatedCurrent = stripSensitiveFields({
          ...storedCurrent,
          ...matched,
          image: matched.image || matched.avatar || storedCurrent.image || null,
          avatar: matched.avatar || matched.image || storedCurrent.avatar || null,
          isImage: Boolean(matched.image || matched.avatar || storedCurrent.image)
        });
        localStorage.setItem('alzaydan_current_user', JSON.stringify(updatedCurrent));
      }
    }
  } catch {}

  window.dispatchEvent(new Event('alzaydan_user_updated'));
}

/**
 * Sync users directory directly from Cloudflare D1 (replaces cache cleanly)
 */
export async function syncUsersFromD1() {
  const apiUsers = await fetchUsersFromApi();
  if (Array.isArray(apiUsers)) {
    saveStoredUsers(apiUsers);
    return memoryUsersCache;
  }
  return memoryUsersCache;
}

/**
 * Add a new user directly in D1 (awaits confirmation) and update local session cache
 */
export async function addStoredUser(newUser) {
  if (!newUser || !newUser.name) return memoryUsersCache;
  const payload = { ...newUser, isNew: true };
  delete payload.avatar;
  const res = await saveUserToApi(payload);
  const confirmed = stripSensitiveFields(res?.user ? { ...newUser, ...res.user } : newUser);

  const cleanEmail = (confirmed.email || '').toLowerCase().trim();
  const filtered = memoryUsersCache.filter((u) => {
    if (String(u.id) === String(confirmed.id)) return false;
    if (cleanEmail && (u.email || '').toLowerCase().trim() === cleanEmail) return false;
    return true;
  });

  const updated = [confirmed, ...filtered];
  saveStoredUsers(updated);
  return updated;
}

/**
 * Update an existing user directly in D1 (awaits confirmation) and sync session cache
 */
export async function updateStoredUser(userPayload) {
  if (!userPayload || !userPayload.email) {
    throw new Error('Email is required to update user');
  }
  const apiPayload = { ...userPayload };
  delete apiPayload.avatar;

  const res = await saveUserToApi(apiPayload);
  const confirmed = stripSensitiveFields(res?.user ? { ...userPayload, ...res.user } : userPayload);
  const cleanEmail = (confirmed.email || '').toLowerCase().trim();

  const updated = memoryUsersCache.some((u) => String(u.id) === String(confirmed.id))
    ? memoryUsersCache.map((u) => (String(u.id) === String(confirmed.id) ? confirmed : u))
    : [
        confirmed,
        ...memoryUsersCache.filter(
          (u) => !(cleanEmail && (u.email || '').toLowerCase().trim() === cleanEmail)
        )
      ];

  saveStoredUsers(updated);
  return { user: confirmed, users: updated };
}

/**
 * Retrieve cached active users (populated from Cloudflare D1)
 */
export function getStoredUsers() {
  return memoryUsersCache;
}

export function getStoredUserNames() {
  return memoryUsersCache.map((u) => u.name).filter(Boolean);
}

export function getUserSelectOptions() {
  return memoryUsersCache.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role || u.crmProfile || u.designation || 'Sales Executive',
    roleTier: u.roleTier || 'staff',
    displayName: `${u.name} (${u.role || u.crmProfile || 'Employee'})`
  }));
}

/**
 * Get the currently logged-in user from active session (returns null if unauthenticated)
 */
/**
 * Name of the person who is logged in, used as Owner / Created By / Prepared By
 * on new sales documents. Falls back to 'Super Admin' if no session is found.
 */
export function getCurrentUserName() {
  const u = getLoggedInUser();
  return String(u?.name || u?.displayName || '').trim() || 'Super Admin';
}

export function getLoggedInUser() {
  try {
    const raw = localStorage.getItem('alzaydan_current_user');
    if (raw) {
      const u = JSON.parse(raw);
      return {
        ...u,
        image: u.image || u.avatar || null,
        avatar: u.avatar || u.image || null,
        isImage: Boolean(u.image || u.avatar)
      };
    }
  } catch {}
  return null;
}

/**
 * Check if the user is a Sales Executive / Frontline Staff
 */
export function isSalesExecutive(user) {
  const u = user || getLoggedInUser();
  if (!u) return false;
  const tier = getUserTier(u);
  return tier === 'staff';
}

/**
 * Determine the user role tier: 'super-admin' | 'manager' | 'team-lead' | 'staff'
 */
export function getUserTier(user) {
  const u = user || getLoggedInUser();
  if (!u) return 'staff';
  const roleTier = (u.roleTier || '').toLowerCase().trim();
  const role = (u.role || '').toLowerCase().trim();
  const desig = (u.designation || '').toLowerCase().trim();
  const crmProfile = (u.crmProfile || '').toLowerCase().trim();

  if (
    roleTier === 'super-admin' ||
    roleTier === 'super_admin' ||
    role.includes('super admin') ||
    role === 'super_admin' ||
    role.includes('ceo') ||
    crmProfile.includes('super admin')
  ) {
    return 'super-admin';
  }

  if (
    roleTier === 'manager' ||
    role.includes('manager') ||
    desig.includes('manager') ||
    crmProfile.includes('manager')
  ) {
    return 'manager';
  }

  if (
    roleTier === 'team-lead' ||
    roleTier === 'team_lead' ||
    role.includes('team lead') ||
    role.includes('lead') ||
    desig.includes('team lead') ||
    crmProfile.includes('team lead')
  ) {
    return 'team-lead';
  }

  return 'staff';
}

/**
 * Filter tasks according to organizational hierarchy rules
 */
export function filterTasksByRole(tasks, user) {
  if (!Array.isArray(tasks)) return [];
  const u = user || getLoggedInUser();
  if (!u) return [];
  const tier = getUserTier(u);

  if (tier === 'super-admin' || tier === 'manager') {
    return tasks;
  }

  const userEmail = (u?.email || '').toLowerCase().trim();
  const userName = (u?.name || '').toLowerCase().trim();
  const username = (u?.username || '').toLowerCase().trim();

  const matchesField = (val) => {
    const f = (val || '').toLowerCase().trim();
    if (!f) return false;
    return (
      f === userName ||
      f === userEmail ||
      (username && (f === username || f.includes(username)))
    );
  };

  if (tier === 'staff') {
    return tasks.filter(
      (t) => matchesField(t.assignee || t.assignedTo) || matchesField(t.createdBy) || matchesField(t.assigneeEmail)
    );
  }

  if (tier === 'team-lead') {
    const staffNames = memoryUsersCache
      .filter((emp) => getUserTier(emp) === 'staff')
      .map((emp) => (emp.name || '').toLowerCase().trim())
      .filter(Boolean);

    return tasks.filter((t) => {
      const assignee = (t.assignee || t.assignedTo || '').toLowerCase().trim();
      if (matchesField(assignee) || matchesField(t.createdBy)) return true;
      if (staffNames.some((n) => assignee === n || assignee.includes(n))) return true;
      return false;
    });
  }

  return tasks;
}

export function canManageUsers(user) {
  const u = user || getLoggedInUser();
  if (!u) return false;
  return !isSalesExecutive(u);
}

export function canAccessSettings(user) {
  const u = user || getLoggedInUser();
  if (!u) return false;
  const tier = getUserTier(u);
  return tier === 'super-admin' || tier === 'manager';
}

export function canAccessReports(user) {
  const u = user || getLoggedInUser();
  if (!u) return false;
  const tier = getUserTier(u);
  return tier === 'super-admin' || tier === 'manager';
}

export function filterLeadsByRole(leads, user) {
  if (!Array.isArray(leads)) return [];
  const u = user || getLoggedInUser();
  if (!u) return [];
  const tier = getUserTier(u);

  if (tier === 'super-admin' || tier === 'manager') {
    return leads;
  }

  const userEmail = (u?.email || '').toLowerCase().trim();
  const userName = (u?.name || '').toLowerCase().trim();
  const username = (u?.username || '').toLowerCase().trim();

  const matchesUser = (field) => {
    const f = (field || '').toLowerCase().trim();
    if (!f) return false;
    if (f === userName || f === userEmail) return true;
    if (username && (f === username || f.includes(username))) return true;
    return false;
  };

  if (tier === 'staff') {
    return leads.filter((l) => matchesUser(l.assignedTo) || matchesUser(l.owner) || matchesUser(l.createdBy));
  }

  if (tier === 'team-lead') {
    const staffNames = memoryUsersCache
      .filter((emp) => getUserTier(emp) === 'staff')
      .map((emp) => (emp.name || '').toLowerCase().trim())
      .filter(Boolean);

    return leads.filter((l) => {
      if (matchesUser(l.assignedTo) || matchesUser(l.owner) || matchesUser(l.createdBy)) return true;
      const assigned = (l.assignedTo || '').toLowerCase().trim();
      const owner = (l.owner || '').toLowerCase().trim();
      return staffNames.some((n) => assigned.includes(n) || owner.includes(n));
    });
  }

  return leads;
}
