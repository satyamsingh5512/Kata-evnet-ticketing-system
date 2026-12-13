import { type FormEvent, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { AssistantWidget } from '../assistant/AssistantWidget';
import { useAuth } from '../auth/AuthContext';
import { categoryLinks } from '../events/categoryLinks';
import { Brand } from '../ui/Brand';
import { Button } from '../ui/Button';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center border-b-2 text-sm font-semibold ${
    isActive ? 'border-stamp text-white' : 'border-transparent text-white/75 hover:text-white'
  }`;

const categoryLinkClass = 'inline-flex min-h-11 items-center text-sm text-white/75 hover:text-white';

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();
  // The full assistant page has its own chat, so the corner widget stays out of the way there.
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="site-header sticky top-0 z-20 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Brand />
          <HeaderSearch />
          <div className="ml-auto flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden items-center gap-2 text-sm text-ink-muted sm:inline-flex">
                  <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-paper font-semibold text-ink">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  Hi, {user.name}
                </span>
                <Button variant="primary" className="min-h-9 px-3 text-sm" onClick={logout}>
                  Log out
                </Button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-9 items-center rounded-lg bg-stamp px-4 text-sm font-semibold text-white hover:bg-stamp-dark"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
        <div className="bg-night">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 px-4">
            <NavLink to="/events" end viewTransition className={navLinkClass}>
              Events
            </NavLink>
            {categoryLinks.map((link) => (
              <Link key={link.category} to={link.href} viewTransition className={categoryLinkClass}>
                {link.label}
              </Link>
            ))}
            {user && (
              <span className="flex flex-wrap gap-x-6 sm:ml-auto">
                <NavLink to="/bookings" viewTransition className={navLinkClass}>
                  My bookings
                </NavLink>
                <NavLink to="/assistant" viewTransition className={navLinkClass}>
                  Assistant
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin/events" viewTransition className={navLinkClass}>
                    Manage events
                  </NavLink>
                )}
              </span>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <SiteFooter />
      {user && pathname !== '/assistant' && <AssistantWidget />}
    </div>
  );
}

function HeaderSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const name = query.trim();
    navigate(name ? `/events?name=${encodeURIComponent(name)}` : '/events', { viewTransition: true });
  }

  return (
    <form onSubmit={handleSubmit} className="order-last flex w-full items-center sm:order-none sm:w-auto sm:flex-1 lg:max-w-xl">
      <label htmlFor="header-search" className="sr-only">
        Search for events
      </label>
      <input
        id="header-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search for concerts, conferences, sports and theatre"
        className="min-h-10 flex-1 rounded-l-lg border border-r-0 border-line bg-paper px-3 text-sm"
      />
      <button
        type="submit"
        aria-label="Search events"
        className="min-h-10 rounded-r-lg border border-line bg-paper px-3 text-ink-muted hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="8.5" cy="8.5" r="6" />
          <path d="m13 13 5 5" />
        </svg>
      </button>
    </form>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-10 bg-night text-white/60">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div>
          <Brand inverted />
          <p className="mt-2">Book seats for concerts, conferences, sports and theatre.</p>
        </div>
        <nav aria-label="Categories">
          <p className="mb-2 font-semibold text-white">Browse</p>
          <ul className="flex flex-col gap-1">
            {categoryLinks.map((link) => (
              <li key={link.category}>
                <Link to={link.href} className="hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="sm:text-right">Built for the Incubyte ticket booking kata.</p>
      </div>
    </footer>
  );
}
