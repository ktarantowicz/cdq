import { useForm } from 'react-hook-form';
import { api, type UserListItem, type CreateUserBody, type ApiError } from '../../api/client';
import styles from './MembersPage.module.css';

export function AddUserForm({ onSuccess }: { onSuccess: (user: UserListItem) => void }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserBody>({ defaultValues: { role: 'member' } });

  const onSubmit = async (data: CreateUserBody) => {
    try {
      const newUser = await api.createUser(data);
      reset({ firstName: '', lastName: '', email: '', password: '', role: 'member' });
      onSuccess(newUser);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.data?.errors) {
        for (const e of apiErr.data.errors) {
          setError(e.field as keyof CreateUserBody, { message: e.message });
        }
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    }
  };

  return (
    <section className={styles.addForm}>
      <h2>Add user</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.fields}>
          <div className={styles.field}>
            <label htmlFor="add-firstName">First name<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input id="add-firstName" type="text" required {...register('firstName', { required: 'Required' })} />
            {errors.firstName && <span className={styles.error}>{errors.firstName.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="add-lastName">Last name<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input id="add-lastName" type="text" required {...register('lastName', { required: 'Required' })} />
            {errors.lastName && <span className={styles.error}>{errors.lastName.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="add-email">Email<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input
              id="add-email"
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
            <label htmlFor="add-password">Password<span className="req" aria-hidden="true" title="Required"> *</span></label>
            <input
              id="add-password"
              type="password"
              required
              {...register('password', {
                required: 'Required',
                minLength: { value: 8, message: 'Minimum 8 characters' },
              })}
            />
            {errors.password && <span className={styles.error}>{errors.password.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="add-role">Role</label>
            <select id="add-role" {...register('role')}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        {errors.root && <p className={styles.globalError}>{errors.root.message}</p>}

        <div className={styles.formActions}>
          <button type="submit" className={styles.addBtn} disabled={isSubmitting}>
            {isSubmitting ? 'Adding…' : 'Add user'}
          </button>
        </div>
      </form>
    </section>
  );
}
