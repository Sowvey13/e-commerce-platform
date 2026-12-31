export const STAFF_ROLES = ['admin', 'editor'];

export function isStaffUser(user) {
  const role = String(user?.role ?? '').trim().toLowerCase();
  return STAFF_ROLES.includes(role);
}