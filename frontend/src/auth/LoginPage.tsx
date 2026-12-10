import { type FormEvent, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { errorMessage } from '../lib/errors';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { AuthCard } from './AuthCard';
import { useAuth } from './AuthContext';
import { type FieldErrors, hasErrors, validateLogin } from './validation';

export function LoginPage() {
  const { user, login, notice } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<'email' | 'password'>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const errors = validateLogin(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    setIsSubmitting(true);
    setServerError(null);
    try {
      await login({ email: form.email.trim(), password: form.password });
    } catch (error) {
      setServerError(errorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Log in">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {notice && <Alert tone="info">{notice}</Alert>}
        {serverError && <Alert>{serverError}</Alert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          error={fieldErrors.email}
          onChange={(event) => setForm({ ...form, email: event.target.value })}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          error={fieldErrors.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
        />
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in' : 'Log in'}
        </Button>
      </form>
      <p className="mt-6 text-ink-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
