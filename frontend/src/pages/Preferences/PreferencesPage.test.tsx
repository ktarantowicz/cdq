import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PreferencesPage } from './PreferencesPage';
import { api } from '../../api/client';

const mockSetPreferences = vi.fn();

const savedPreferences = {
  theme: 'light' as const,
  tablePreferences: {
    visibleColumns: ['firstName', 'lastName', 'email', 'role'] as any,
    defaultSort: 'firstName' as const,
  },
  savedAt: '2026-01-01T00:00:00.000Z',
};

vi.mock('../../store/authStore', () => ({
  useAuthStore: (selector: any) =>
    selector({ user: { id: 'user-1' }, loading: false, setUser: vi.fn(), setLoading: vi.fn() }),
}));

vi.mock('../../store/preferencesStore', () => ({
  usePreferencesStore: Object.assign(
    () => ({ preferences: savedPreferences, setPreferences: mockSetPreferences }),
    { getState: () => ({ preferences: savedPreferences }) },
  ),
}));

vi.mock('../../api/client', () => ({
  api: { saveUserPreferences: vi.fn() },
}));

describe('PreferencesPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('save — submits correct payload and updates store from server response', async () => {
    const serverResponse = {
      theme: 'dark' as const,
      tablePreferences: { visibleColumns: ['firstName', 'lastName'] as any, defaultSort: 'lastName' as const },
      savedAt: '2026-01-02T00:00:00.000Z',
    };
    vi.mocked(api.saveUserPreferences).mockResolvedValue(serverResponse);

    render(<PreferencesPage />);

    await userEvent.click(screen.getByRole('radio', { name: /dark/i }));
    await userEvent.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() => {
      expect(api.saveUserPreferences).toHaveBeenCalledWith('user-1', {
        theme: 'dark',
        tablePreferences: {
          visibleColumns: ['firstName', 'lastName', 'email', 'role'],
          defaultSort: 'firstName',
        },
      });
      expect(mockSetPreferences).toHaveBeenCalledWith(serverResponse);
    });
  });

  it('reset — restores form to last saved state after edits', async () => {
    render(<PreferencesPage />);

    await userEvent.click(screen.getByRole('radio', { name: /dark/i }));
    expect(screen.getByRole('radio', { name: /dark/i })).toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: /reset/i }));

    expect(screen.getByRole('radio', { name: /light/i })).toBeChecked();
    expect(screen.getByRole('radio', { name: /dark/i })).not.toBeChecked();
  });
});
