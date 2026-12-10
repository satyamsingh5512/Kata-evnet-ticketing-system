import type { ReactNode } from 'react';

const toneClasses = {
  error: 'border-stamp text-stamp',
  info: 'border-ink text-ink',
  success: 'border-ok text-ok',
};

export function Alert({ tone = 'error', children }: { tone?: keyof typeof toneClasses; children: ReactNode }) {
  // Errors interrupt screen readers; info and success are announced politely.
  const role = tone === 'error' ? 'alert' : 'status';
  return (
    <div role={role} className={`rounded border-l-4 bg-card px-4 py-3 font-semibold ${toneClasses[tone]}`}>
      {children}
    </div>
  );
}
