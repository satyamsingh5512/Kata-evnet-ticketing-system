import { Link } from 'react-router';

// Text logo until there is a real mark (see DESIGN.md).
export function Brand() {
  return (
    <Link to="/" className="inline-flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide">
      <span aria-hidden="true" className="inline-block h-5 w-3 rounded-sm border-2 border-r-0 border-dashed border-stamp" />
      Box Office
    </Link>
  );
}
