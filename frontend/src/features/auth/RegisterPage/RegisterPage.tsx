import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi, useAuth } from '@/api/auth';
import { toApiError } from '@/shared/api/client';
import { useApiQuery } from '@/shared/hooks/useApiQuery';
import CustomSelect from '@/shared/ui/CustomSelect';
import { PATHS } from '@/app/paths';
import type { RegisterRole, UserRole } from '@/types';
import styles from '../LoginPage/LoginPage.module.css';
import local from './RegisterPage.module.css';

interface RegisterPageProps {
  onRegisterSuccess?: (role: UserRole) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  venue?: string;
  password?: string;
  confirm?: string;
}

function validate(values: {
  role: RegisterRole;
  name: string;
  email: string;
  phone: string;
  venue: string;
  password: string;
  confirm: string;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (values.name.trim().split(/\s+/).length < 2) errors.name = 'Вкажіть прізвище та імʼя';
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Вкажіть коректну електронну пошту';
  if (values.role === 'employee') {
    if (values.phone.replace(/\D/g, '').length < 10) {
      errors.phone = 'Вкажіть коректний номер телефону';
    }
    if (!values.venue) errors.venue = 'Оберіть заклад';
  }
  if (values.password.length < 8) errors.password = 'Пароль має містити від 8 символів';
  if (values.confirm !== values.password) errors.confirm = 'Паролі не збігаються';
  return errors;
}

const ROLE_TABS: { role: RegisterRole; label: string }[] = [
  { role: 'owner', label: 'Власник' },
  { role: 'employee', label: 'Працівник' },
];

const icons = {
  user: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z',
  mail: 'M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75',
  phone:
    'M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z',
  lock: 'M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z',
};

function Icon({ path }: { path: string }) {
  return (
    <div className={styles.inputIcon} aria-hidden="true">
      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
      </svg>
    </div>
  );
}

export default function RegisterPage({ onRegisterSuccess }: RegisterPageProps) {
  const { register } = useAuth();
  const venuesQuery = useApiQuery('auth:venues', authApi.venues);
  const [role, setRole] = useState<RegisterRole>('employee');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [venue, setVenue] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errors = validate({ role, name, email, phone, venue, password, confirm });
  const show = (key: keyof FieldErrors) => (touched ? errors[key] : undefined);
  const venueOptions = (venuesQuery.data ?? []).map((v) => v.name);

  const selectRole = (next: RegisterRole) => {
    setRole(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setTouched(true);
    setError(null);
    if (Object.keys(errors).length > 0) return;
    setIsSubmitting(true);
    try {
      const user = await register({ role, name, email, phone, venue, password });
      onRegisterSuccess?.(user.role);
    } catch (err) {
      setError(toApiError(err).message);
      setIsSubmitting(false);
    }
  };

  const fieldError = (key: keyof FieldErrors, id: string) =>
    show(key) ? (
      <p id={`${id}Error`} className={local.fieldError}>
        {show(key)}
      </p>
    ) : null;

  return (
    <div className={styles.container}>
      <div aria-hidden="true" className={styles.ambientLight1} />
      <div aria-hidden="true" className={styles.ambientLight2} />

      <div className={styles.spacer} />

      <div className={styles.cardWrapper}>
        <section aria-label="Форма реєстрації ShiftPay" className={styles.card}>
          <header className={styles.header}>
            <div className={styles.brand}>
              <div className={styles.brandLogo} aria-hidden="true">
                <span>[S/]</span>
              </div>
              <span className={styles.brandText}>ShiftPay</span>
            </div>

            <h1 className={styles.title}>Реєстрація</h1>
            <p className={styles.subtitle}>Оберіть, ким ви будете в системі</p>
          </header>

          <div
            role="tablist"
            aria-label="Вибір ролі"
            className={styles.tablist}
            style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}
          >
            {ROLE_TABS.map((tab) => (
              <button
                key={tab.role}
                type="button"
                role="tab"
                aria-selected={role === tab.role}
                onClick={() => selectRole(tab.role)}
                className={`${styles.tab} ${role === tab.role ? styles.tabActive : ''}`}
              >
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className={`${styles.form} ${local.form}`} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="regName" className={styles.label}>
                Прізвище та імʼя
              </label>
              <div className={styles.inputWrapper}>
                <Icon path={icons.user} />
                <input
                  id="regName"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Шевченко Олена"
                  aria-invalid={Boolean(show('name'))}
                  className={styles.input}
                />
              </div>
              {fieldError('name', 'regName')}
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="regEmail" className={styles.label}>
                Електронна пошта
              </label>
              <div className={styles.inputWrapper}>
                <Icon path={icons.mail} />
                <input
                  id="regEmail"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  aria-invalid={Boolean(show('email'))}
                  className={styles.input}
                />
              </div>
              {fieldError('email', 'regEmail')}
            </div>

            {role === 'employee' && (
              <>
                <div className={styles.formGroup}>
                  <label htmlFor="regPhone" className={styles.label}>
                    Телефон
                  </label>
                  <div className={styles.inputWrapper}>
                    <Icon path={icons.phone} />
                    <input
                      id="regPhone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+380 50 123 45 67"
                      aria-invalid={Boolean(show('phone'))}
                      className={styles.input}
                    />
                  </div>
                  {fieldError('phone', 'regPhone')}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="regVenue" className={styles.label}>
                    Заклад
                  </label>
                  <CustomSelect
                    id="regVenue"
                    value={venue}
                    onChange={setVenue}
                    options={venueOptions}
                    placeholder={venuesQuery.isLoading ? 'Завантаження…' : 'Оберіть заклад'}
                    ariaLabel="Заклад"
                  />
                  {fieldError('venue', 'regVenue')}
                </div>
              </>
            )}

            <div className={styles.formGroup}>
              <label htmlFor="regPassword" className={styles.label}>
                Пароль
              </label>
              <div className={styles.inputWrapper}>
                <Icon path={icons.lock} />
                <input
                  id="regPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Мінімум 8 символів"
                  aria-invalid={Boolean(show('password'))}
                  className={`${styles.input} ${styles.inputPassword}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                  className={styles.passwordToggle}
                >
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </button>
              </div>
              {fieldError('password', 'regPassword')}
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="regConfirm" className={styles.label}>
                Підтвердження пароля
              </label>
              <div className={styles.inputWrapper}>
                <Icon path={icons.lock} />
                <input
                  id="regConfirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Повторіть пароль"
                  aria-invalid={Boolean(show('confirm'))}
                  className={styles.input}
                />
              </div>
              {fieldError('confirm', 'regConfirm')}
            </div>

            {error && (
              <div role="alert" className={styles.errorBox}>
                {error}
              </div>
            )}

            <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
              {isSubmitting ? 'Створення акаунта…' : 'Зареєструватися'}
            </button>
          </form>

          <p className={local.note}>
            {role === 'employee'
              ? 'Ставку встановлює власник закладу після реєстрації. Акаунти адміністраторів створює власник бізнесу.'
              : 'Акаунт власника дає доступ до закладів, команди, виплат та аналітики.'}
          </p>

          <div className={styles.footerLinks}>
            <p>
              Вже маєте акаунт?{' '}
              <Link to={PATHS.login} className={styles.link}>
                Увійти
              </Link>
            </p>
          </div>
        </section>
      </div>

      <footer className={styles.footer}>
        <p className={styles.footerText}>
          © 2026 ShiftPay • Безпечний вхід для закладів та персоналу
        </p>
      </footer>
    </div>
  );
}
