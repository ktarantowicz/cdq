import { API_BASE } from '../constants';
import type { User, Preferences } from '../types';

export interface ApiError {
  status: number;
  data: { errors?: { field: string; message: string }[]; message?: string } | null;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw { status: res.status, data } as ApiError;
  return data as T;
}

export interface RegisterBody {
  firstName: string;
  lastName: string;
  email: string;
  organizationName: string;
  password: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface CreateUserBody {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role?: 'admin' | 'member';
}

export type PreferencesBody = Omit<Preferences, 'savedAt'>;

export interface UserListItem {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  organizationId: string;
}

export const api = {
  register: (body: RegisterBody) =>
    request<User>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: LoginBody) =>
    request<User>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () =>
    request<{ ok: true }>('/auth/logout', { method: 'POST' }),
  getMe: () =>
    request<User>('/auth/me'),

  getUsers: () =>
    request<UserListItem[]>('/users'),
  createUser: (body: CreateUserBody) =>
    request<UserListItem>('/users', { method: 'POST', body: JSON.stringify(body) }),

  getUserPreferences: (userId: string) =>
    request<Preferences>(`/users/${userId}/preferences`),
  saveUserPreferences: (userId: string, body: PreferencesBody) =>
    request<Preferences>(`/users/${userId}/preferences`, { method: 'PUT', body: JSON.stringify(body) }),
};
