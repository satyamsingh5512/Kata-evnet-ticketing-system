import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Brand } from '../ui/Brand';
import { Button } from '../ui/Button';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center border-b-4 px-1 font-display text-lg font-semibold uppercase tracking-wide ${
    isActive ? 'border-stamp' : 'border-transparent hover:border-line'
  }`;

export function AppLayout() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-2 border-ink bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Brand />
          <nav aria-label="Main" className="flex flex-wrap gap-x-5">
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
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-ink-muted sm:inline">{user?.name}</span>
            <Button variant="quiet" onClick={logout}>
              Log out
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
