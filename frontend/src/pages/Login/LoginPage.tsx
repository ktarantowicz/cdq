import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { api, type LoginBody, type ApiError } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginBody>();

  const onSubmit = async (data: LoginBody) => {
    try {
      const user = await api.login(data);
      setUser(user);
      navigate('/members', { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.status === 401) {
        setError('root', { message: 'Invalid email or password' });
      } else if (apiErr.data?.errors) {
        for (const e of apiErr.data.errors) {
          setError(e.field as keyof LoginBody, { message: e.message });
        }
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Log in</h1>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className={styles.field}>
            <label htmlFor="email">Email<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input
              id="email"
              type="email"
              required
              {...register('email', {
                required: 'Required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' },
              })}
            />
            {errors.email && <span className={styles.error}>{errors.email.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input
              id="password"
              type="password"
              required
              {...register('password', { required: 'Required' })}
            />
            {errors.password && <span className={styles.error}>{errors.password.message}</span>}
          </div>

          {errors.root && <p className={styles.globalError}>{errors.root.message}</p>}

          <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className={styles.footer}>
          No account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}
