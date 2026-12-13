import { Link } from 'react-router';

// Text logo until there is a real mark (see DESIGN.md).
export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl ${inverted ? 'text-white' : 'text-ink'}`}
    >
      <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-stamp text-base text-white">
        B
      </span>
      <span>
        box<span className="text-stamp">office</span>
      </span>
    </Link>
  );
}
