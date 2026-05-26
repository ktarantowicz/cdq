import { useEffect, useState } from 'react';
import { api, type UserListItem } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { usePreferencesStore } from '../../store/preferencesStore';
import { COLUMN_LABELS } from '../../constants';
import { AddUserForm } from './AddUserForm';
import styles from './MembersPage.module.css';

export function MembersPage() {
  const user = useAuthStore((s) => s.user);
  const preferences = usePreferencesStore((s) => s.preferences);

  const [members, setMembers] = useState<UserListItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getUsers()
      .then(setMembers)
      .catch(() => setError('Failed to load members'))
      .finally(() => setLoading(false));
  }, []);

  const handleAddUser = (newUser: UserListItem) => {
    setMembers((prev) => (prev ? [...prev, newUser] : [newUser]));
  };

  const visibleColumns = preferences?.tablePreferences?.visibleColumns ?? [];

  const defaultSort =
    (preferences?.tablePreferences?.defaultSort as keyof UserListItem | undefined) ?? 'firstName';

  const sortedMembers = members
    ? [...members].sort((a, b) =>
        String(a[defaultSort] ?? '').localeCompare(String(b[defaultSort] ?? '')),
      )
    : [];

  return (
    <div className={styles.page}>
      <h1>Members</h1>

      {user?.role === 'admin' && <AddUserForm onSuccess={handleAddUser} />}

      {loading && <p className={styles.statusMsg}>Loading members…</p>}
      {error && <p className={styles.errorMsg}>{error}</p>}

      {!loading && !error && members && (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                {visibleColumns.map((col) => (
                  <th key={col} aria-sort={col === defaultSort ? 'ascending' : undefined}>
                    {COLUMN_LABELS[col] ?? col}
                    {col === defaultSort && <span aria-hidden="true"> &#9650;</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedMembers.map((m) => (
                <tr key={m.id}>
                  {visibleColumns.map((col) => (
                    <td key={col}>{String(m[col as keyof UserListItem] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
