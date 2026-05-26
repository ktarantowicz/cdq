import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { usePreferencesStore } from '../../store/preferencesStore';
import styles from './DashboardLayout.module.css';

export function DashboardLayout() {
  const navigate = useNavigate();
  const { user, setUser } = useAuthStore();
  const setPreferences = usePreferencesStore((s) => s.setPreferences);

  const handleLogout = async () => {
    await api.logout().catch(() => null);
    setUser(null);
    setPreferences(null);
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <nav className={styles.nav}>
        <div className={styles.navLinks}>
          <NavLink
            to="/members"
            className={({ isActive }) => isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
          >
            Members
          </NavLink>
          <NavLink
            to="/preferences"
            className={({ isActive }) => isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
          >
            Preferences
          </NavLink>
        </div>
        <div className={styles.navRight}>
          {user && (
            <span className={styles.userInfo}>
              {user.firstName} {user.lastName} &middot; {user.role} &middot; {user.organizationName}
            </span>
          )}
          <button className={styles.logoutBtn} onClick={handleLogout}>Log out</button>
        </div>
      </nav>
      <div className={styles.content}>
        <Outlet />
      </div>
    </div>
  );
}
