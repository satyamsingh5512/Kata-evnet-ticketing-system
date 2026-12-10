import type { ReactNode } from 'react';
import { Button } from './Button';

export function LoadingState({ label }: { label: string }) {
  return (
    <p role="status" className="py-12 text-center font-display text-2xl uppercase text-ink-muted">
      {label}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border-2 border-dashed border-line px-6 py-12 text-center text-lg text-ink-muted">
      {children}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 rounded-md border-2 border-stamp bg-card px-6 py-10 text-center">
      <p className="font-semibold text-stamp">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
