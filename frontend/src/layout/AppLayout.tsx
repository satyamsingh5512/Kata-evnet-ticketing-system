import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../ui/Brand';
import { Button } from '../ui/Button';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center border-b-2 text-sm font-semibold ${
    isActive ? 'border-stamp text-white' : 'border-transparent text-white/75 hover:text-white'
  }`;

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-card shadow-ticket">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <Brand />
          <div className="ml-auto flex items-center gap-3">
            {user && (
              <span className="hidden items-center gap-2 text-sm text-ink-muted sm:inline-flex">
                <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-paper font-semibold text-ink">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                Hi, {user.name}
              </span>
            )}
            <Button variant="primary" className="min-h-9 px-3 text-sm" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
        <div className="bg-night">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap gap-x-6 px-4">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My bookings
            </NavLink>
            <NavLink to="/assistant" className={navLinkClass}>
              Assistant
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin/events" className={navLinkClass}>
                Manage events
              </NavLink>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="bg-night py-6 text-center text-sm text-white/60">
        Box Office. Book seats for concerts, conferences, sports and theatre.
      </footer>
    </div>
  );
}
