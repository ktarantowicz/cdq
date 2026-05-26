export type Role = 'admin' | 'member';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  organizationId: string;
  organizationName: string;
}

export interface Preferences {
  theme: 'light' | 'dark';
  tablePreferences: {
    visibleColumns: Array<'firstName' | 'lastName' | 'email' | 'role'>;
    defaultSort: 'firstName' | 'lastName' | 'email';
  };
  savedAt?: string;
}
