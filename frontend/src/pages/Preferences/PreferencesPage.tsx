import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { api, type PreferencesBody, type ApiError } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { usePreferencesStore } from '../../store/preferencesStore';
import { MEMBER_COLUMNS, MEMBER_SORT_OPTIONS, COLUMN_LABELS } from '../../constants';
import type { Preferences } from '../../types';
import styles from './PreferencesPage.module.css';

type FormValues = PreferencesBody;

function toFormValues(prefs: Preferences): FormValues {
  return {
    theme: prefs.theme,
    tablePreferences: {
      visibleColumns: prefs.tablePreferences.visibleColumns,
      defaultSort: prefs.tablePreferences.defaultSort,
    },
  };
}

export function PreferencesPage() {
  const user = useAuthStore((s) => s.user);
  const { preferences, setPreferences } = usePreferencesStore();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    defaultValues: preferences ? toFormValues(preferences) : undefined,
  });

  useEffect(() => {
    if (preferences) reset(toFormValues(preferences));
  }, [preferences?.savedAt]);

  useEffect(() => {
    return () => {
      const savedTheme = usePreferencesStore.getState().preferences?.theme ?? 'light';
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    };
  }, []);

  const liveTheme = watch('theme');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', liveTheme === 'dark');
  }, [liveTheme]);

  const onSubmit = async (data: FormValues) => {
    if (!user) return;
    try {
      const saved = await api.saveUserPreferences(user.id, data);
      setPreferences(saved);
      reset(toFormValues(saved));
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.data?.errors) {
        for (const e of apiErr.data.errors) {
          setError(e.field as any, { message: e.message });
        }
      } else {
        setError('root', { message: 'Something went wrong. Please try again.' });
      }
    }
  };

  const handleReset = () => {
    if (preferences) reset(toFormValues(preferences));
  };

  if (!preferences) return <p>Loading preferences…</p>;

  return (
    <div className={styles.page}>
      <h1>Preferences</h1>

      {preferences.savedAt && (
        <p className={styles.savedAt}>
          Last saved at: {new Date(preferences.savedAt).toLocaleString()}
        </p>
      )}

      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <fieldset className={styles.section}>
          <legend>Theme</legend>
          <div className={styles.radioGroup}>
            <label>
              <input type="radio" value="light" {...register('theme')} />
              Light
            </label>
            <label>
              <input type="radio" value="dark" {...register('theme')} />
              Dark
            </label>
          </div>
          {errors.theme && <span className={styles.fieldError}>{errors.theme.message}</span>}
        </fieldset>

        <fieldset className={styles.section}>
          <legend>Visible columns</legend>
          <div className={styles.checkboxGroup}>
            <Controller
              name="tablePreferences.visibleColumns"
              control={control}
              rules={{ validate: (v) => v.length > 0 || 'Select at least one column' }}
              render={({ field }) => (
                <>
                  {MEMBER_COLUMNS.map((col) => (
                    <label key={col}>
                      <input
                        type="checkbox"
                        value={col}
                        checked={!!field.value?.includes(col)}
                        onChange={(e) => {
                          const current = field.value ?? [];
                          if (e.target.checked) {
                            field.onChange([...current, col]);
                          } else {
                            field.onChange(current.filter((v) => v !== col));
                          }
                        }}
                      />
                      {COLUMN_LABELS[col]}
                    </label>
                  ))}
                </>
              )}
            />
          </div>
          {!!errors.tablePreferences?.visibleColumns && (
            <span className={styles.fieldError}>Select at least one column</span>
          )}
        </fieldset>

        <div className={styles.section}>
          <div className={styles.field}>
            <label htmlFor="defaultSort">Default sort</label>
            <select id="defaultSort" {...register('tablePreferences.defaultSort')}>
              {MEMBER_SORT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{COLUMN_LABELS[opt]}</option>
              ))}
            </select>
            {errors.tablePreferences?.defaultSort && (
              <span className={styles.fieldError}>{errors.tablePreferences.defaultSort.message}</span>
            )}
          </div>
        </div>

        {isDirty && <p className={styles.dirtyBadge}>Unsaved changes</p>}
        {errors.root && <p className={styles.globalError}>{errors.root.message}</p>}

        <div className={styles.actions}>
          <button type="submit" className={styles.saveBtn} disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className={styles.resetBtn} onClick={handleReset} disabled={!isDirty}>
            Reset
          </button>
        </div>
      </form>
    </div>
  );
}
