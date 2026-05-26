export const API_BASE = '/api/v1';

export const MEMBER_COLUMNS = ['firstName', 'lastName', 'email', 'role'] as const;
export const MEMBER_SORT_OPTIONS = ['firstName', 'lastName', 'email'] as const;
export const COLUMN_LABELS: Record<string, string> = {
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'Email',
  role: 'Role',
};
