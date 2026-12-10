import { type FormEvent, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { errorMessage } from '../lib/errors';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { AuthCard } from './AuthCard';
import { useAuth } from './AuthContext';
import { type FieldErrors, hasErrors, validateRegistration } from './validation';

export function RegisterPage() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<'name' | 'email' | 'password'>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const errors = validateRegistration(form);
    setFieldErrors(errors);
    if (hasErrors(errors)) return;

    setIsSubmitting(true);
    setServerError(null);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
    } catch (error) {
      setServerError(errorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard title="Create account">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {serverError && <Alert>{serverError}</Alert>}
        <TextField
          label="Name"
          autoComplete="name"
          value={form.name}
          error={fieldErrors.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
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
          autoComplete="new-password"
          hint="At least 8 characters"
          value={form.password}
          error={fieldErrors.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
        />
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account' : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
