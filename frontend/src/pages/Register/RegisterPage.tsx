import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { api, type RegisterBody, type ApiError } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import styles from './RegisterPage.module.css';

export function RegisterPage() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterBody>();

  const onSubmit = async (data: RegisterBody) => {
    try {
      const user = await api.register(data);
      setUser(user);
      navigate('/members', { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.data?.errors) {
        for (const e of apiErr.data.errors) {
          setError(e.field as keyof RegisterBody, { message: e.message });
        }
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Create account</h1>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className={styles.field}>
            <label htmlFor="firstName">First name<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input id="firstName" type="text" required {...register('firstName', { required: 'Required' })} />
            {errors.firstName && <span className={styles.error}>{errors.firstName.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="lastName">Last name<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input id="lastName" type="text" required {...register('lastName', { required: 'Required' })} />
            {errors.lastName && <span className={styles.error}>{errors.lastName.message}</span>}
          </div>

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
            <label htmlFor="organizationName">Organization name<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input id="organizationName" type="text" required {...register('organizationName', { required: 'Required' })} />
            {errors.organizationName && <span className={styles.error}>{errors.organizationName.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input
              id="password"
              type="password"
              required
              {...register('password', {
                required: 'Required',
                minLength: { value: 8, message: 'Minimum 8 characters' },
              })}
            />
            {errors.password && <span className={styles.error}>{errors.password.message}</span>}
          </div>

          {errors.root && <p className={styles.globalError}>{errors.root.message}</p>}

          <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Register'}
          </button>
        </form>

        <p className={styles.footer}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
