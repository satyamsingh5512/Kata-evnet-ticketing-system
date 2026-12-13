import { Link, NavLink } from 'react-router';
import { useAuth } from '../auth/AuthContext';

export const DISCOVER_LINKS = [
  { label: 'Movies', to: '/movies' },
  { label: 'Stream', to: '/stream' },
  { label: 'Events', to: '/events' },
  { label: 'Plays', to: '/events?category=THEATRE' },
  { label: 'Sports', to: '/events?category=SPORTS' },
  { label: 'Activities', to: '/#activities' },
];

export const BUSINESS_LINKS = [
  { label: 'List your show', to: '/list-your-show' },
  { label: 'Corporates', to: '/corporates' },
  { label: 'Offers', to: '/offers' },
  { label: 'Gift Cards', to: '/gift-cards' },
];

const linkClass = 'inline-flex min-h-10 items-center text-sm text-white/80 transition hover:text-white';
const activeLinkClass = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-10 items-center border-b-2 text-sm transition ${
    isActive ? 'border-accent text-white' : 'border-transparent text-white/80 hover:text-white'
  }`;

export function SubNav() {
  const { user, isAdmin } = useAuth();

  return (
    <div className="hidden bg-night md:block">
      <nav aria-label="Main" className="mx-auto flex max-w-[1240px] items-center gap-x-6 px-6">
        {DISCOVER_LINKS.map((link) =>
          link.to.includes('#') || link.to.includes('?') ? (
            <Link key={link.label} to={link.to} viewTransition className={linkClass}>
              {link.label}
            </Link>
          ) : (
            <NavLink key={link.label} to={link.to} end viewTransition className={activeLinkClass}>
              {link.label}
            </NavLink>
          ),
        )}
        <span className="ml-auto flex items-center gap-x-5">
          {user && (
            <>
              <NavLink to="/bookings" viewTransition className={activeLinkClass}>
                My bookings
              </NavLink>
              <NavLink to="/assistant" viewTransition className={activeLinkClass}>
                Assistant
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin/events" viewTransition className={activeLinkClass}>
                  Manage events
                </NavLink>
              )}
              <span aria-hidden="true" className="h-4 w-px bg-white/20" />
            </>
          )}
          {BUSINESS_LINKS.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              viewTransition
              className={({ isActive }) =>
                `hidden min-h-10 items-center text-xs lg:inline-flex ${isActive ? 'text-white' : 'text-white/70 hover:text-white'}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </span>
      </nav>
    </div>
  );
}

export function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  const { user, isAdmin, logout } = useAuth();
  const accountLinks = user
    ? [
        { label: 'My bookings', to: '/bookings' },
        { label: 'Assistant', to: '/assistant' },
        ...(isAdmin ? [{ label: 'Manage events', to: '/admin/events' }] : []),
      ]
    : [{ label: 'Sign in', to: '/login' }];

  return (
    <nav id="mobile-menu" aria-label="Mobile menu" className="slide-in border-t border-line bg-card px-4 pb-4 md:hidden">
      <ul className="flex flex-col">
        {[...DISCOVER_LINKS, ...BUSINESS_LINKS, ...accountLinks].map((link) => (
          <li key={link.label}>
            <Link to={link.to} onClick={onNavigate} className="flex min-h-11 items-center border-b border-line text-base">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {user && (
        <button
          type="button"
          onClick={() => {
            onNavigate();
            logout();
          }}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-stamp text-sm font-medium text-white"
        >
          Log out
        </button>
      )}
    </nav>
  );
}

const TABS = [
  { label: 'Home', to: '/', icon: 'M3 11 12 4l9 7v9h-6v-6H9v6H3v-9Z' },
  { label: 'Movies', to: '/movies', icon: 'M4 5h16v14H4zM4 9h16M8 5v4M12 5v4M16 5v4' },
  { label: 'Events', to: '/events', icon: 'M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V7ZM14 7v12' },
  { label: 'Profile', to: '/bookings', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0' },
];

export function BottomTabBar() {
  const { user } = useAuth();

  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-4">
        {TABS.map((tab) => {
          const to = tab.label === 'Profile' && !user ? '/login' : tab.to;
          return (
            <li key={tab.label}>
              <NavLink
                to={to}
                end
                aria-label={`${tab.label} tab`}
                className={({ isActive }) =>
                  `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'text-accent' : 'text-ink-muted'}`
                }
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                  <path d={tab.icon} />
                </svg>
                <span aria-hidden="true">{tab.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
