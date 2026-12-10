import type { ReactNode } from 'react';
import { Brand } from '../ui/Brand';

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-10 sm:py-16">
      <Brand />
      <section className="mt-8 w-full max-w-md rounded-md border-2 border-ink bg-card p-6 shadow-ticket sm:p-8">
        <h1 className="font-display text-4xl font-bold uppercase">{title}</h1>
        <div className="mt-6">{children}</div>
      </section>
    </main>
  );
}
