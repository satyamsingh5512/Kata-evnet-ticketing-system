import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'quiet';

const variantClasses: Record<Variant, string> = {
  // The stamp red is the app's single accent, so only the main action on a screen uses it.
  primary: 'bg-stamp text-white border-stamp hover:bg-stamp-dark hover:border-stamp-dark',
  secondary: 'bg-card text-ink border-ink hover:bg-paper',
  quiet: 'bg-transparent text-ink border-transparent underline underline-offset-4 hover:decoration-2',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded border-2 px-4 font-display text-lg font-semibold uppercase tracking-wide transition-colors active:translate-y-px disabled:border-line disabled:bg-paper disabled:text-ink-muted ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
