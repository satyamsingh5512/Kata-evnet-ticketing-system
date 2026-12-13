import type { ReactNode } from 'react';
import { Brand } from '../ui/Brand';

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-card shadow-ticket">
        <div className="mx-auto flex max-w-7xl px-4 py-3">
          <Brand />
        </div>
        <div className="h-11 bg-night" />
      </header>
      <main className="flex flex-1 flex-col items-center px-4 py-10 sm:py-16">
        <section className="w-full max-w-md rounded-xl bg-card p-6 shadow-ticket sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  );
}
