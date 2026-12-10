// Mirrors the backend rules so users get instant feedback. The server still has the final say.

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLogin(form: { email: string; password: string }): FieldErrors<'email' | 'password'> {
  const errors: FieldErrors<'email' | 'password'> = {};
  if (!form.email.trim()) errors.email = 'Enter your email';
  else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = 'Enter a valid email';
  if (!form.password) errors.password = 'Enter your password';
  return errors;
}

export function validateRegistration(form: {
  name: string;
  email: string;
  password: string;
}): FieldErrors<'name' | 'email' | 'password'> {
  const errors: FieldErrors<'name' | 'email' | 'password'> = validateLogin(form);
  if (!form.name.trim()) errors.name = 'Enter your name';
  if (form.password && form.password.length < 8) errors.password = 'Use at least 8 characters';
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
