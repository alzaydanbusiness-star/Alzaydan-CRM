// Al Zaydan CRM - Production User & Directory Synchronization Service
// 100% Database-First (Cloudflare D1) - Zero Mock Users
import { fetchUsersFromApi, saveUserToApi, deleteUserFromApi } from '../api/crmApi';

export const CANONICAL_SYSTEM_USERS = [];

let memoryUsersCache = [];

export function getDeletedUserIdentifiers() {
  return [];
}

export function deleteStoredUser(id, email) {
  const target = id || email;
  if (target) {
    deleteUserFromApi(target).catch((err) => console.error('Failed to delete user from D1:', err));
  }
  const emailClean = email ? String(email).toLowerCase().trim() : null;
  const idMatch = id !== undefined && id !== null ? String(id) : null;
  memoryUsersCache = memoryUsersCache.filter((u) => {
    if (idMatch && String(u.id) === idMatch) return false;
    if (emailClean && (u.email || '').toLowerCase().trim() === emailClean) return false;
    return true;
  });
  window.dispatchEvent(new Event('alzaydan_user_updated'));
}

export function unDeleteUser() {
  // No-op in D1-backed mode
}

/**
 * Update in-memory users list, keep current logged-in session synced, and notify listeners
 */
export function saveStoredUsers(users) {
  if (!Array.isArray(users)) return;
  memoryUsersCache = users;

  try {
    const rawCurrent = localStorage.getItem('alzaydan_current_user');
    if (rawCurrent) {
      const storedCurrent = JSON.parse(rawCurrent);
      const currentEmail = (storedCurrent?.email || '').toLowerCase().trim();
      const matched = users.find(
        (u) =>
          (u.email && u.email.toLowerCase().trim() === currentEmail) ||
          (storedCurrent?.id && String(u.id) === String(storedCurrent.id))
      );

      if (matched) {
        const updatedCurrent = {
          ...storedCurrent,
          ...matched,
          image: matched.image || matched.avatar || storedCurrent.image || null,
          avatar: matched.avatar || matched.image || storedCurrent.avatar || null,
          isImage: Boolean(matched.image || matched.avatar || storedCurrent.image)
        };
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
    return apiUsers;
  }
  return memoryUsersCache;
}

/**
 * Add or update a user in D1 and update local session cache
 */
export function addStoredUser(newUser) {
  if (!newUser || !newUser.name) return memoryUsersCache;
  const cleanEmail = (newUser.email || '').toLowerCase().trim();
  const filtered = memoryUsersCache.filter((u) => {
    if (String(u.id) === String(newUser.id)) return false;
    if (cleanEmail && (u.email || '').toLowerCase().trim() === cleanEmail) return false;
    return true;
  });

  const updated = [newUser, ...filtered];
  saveStoredUsers(updated);
  saveUserToApi(newUser).catch((err) => console.error('Failed to save user to D1:', err));
  return updated;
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
