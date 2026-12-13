import { useQuery } from '@tanstack/react-query';
import { type FormEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { loadCatalog, suggest, type Suggestion } from '../discover/catalog';
import { POPULAR_CITIES, useCity } from '../discover/CityContext';
import { Brand } from '../ui/Brand';

interface NavbarProps {
  isMenuOpen: boolean;
  onToggleMenu: () => void;
}

export function Navbar({ isMenuOpen, onToggleMenu }: NavbarProps) {
  const { user, logout } = useAuth();
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  return (
    <div className="bg-card">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-2 gap-y-2 px-4 py-2.5 sm:gap-x-4 sm:px-6">
        <button
          type="button"
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          onClick={onToggleMenu}
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-lg hover:bg-paper md:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {isMenuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        <Brand />
        <SearchBox isOpenOnMobile={isMobileSearchOpen} />
        <div className="ml-auto flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            aria-label="Open search"
            aria-expanded={isMobileSearchOpen}
            onClick={() => setIsMobileSearchOpen((isOpen) => !isOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-paper md:hidden"
          >
            <SearchIcon />
          </button>
          <CityPicker />
          {user ? (
            <>
              <span className="hidden items-center gap-2 text-sm text-ink-muted lg:inline-flex">
                <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-paper font-semibold text-ink">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                Hi, {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                className="hidden min-h-8 items-center rounded-md bg-stamp px-3 text-sm font-medium text-white transition hover:bg-stamp-dark md:inline-flex"
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="hidden min-h-8 items-center rounded-md bg-stamp px-3 text-sm font-medium whitespace-nowrap text-white transition hover:bg-stamp-dark sm:px-4 md:inline-flex"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// A combobox: suggestions from the mock catalog for the chosen city, arrow keys to move,
// Enter to pick. Submitting searches the real events list.
function SearchBox({ isOpenOnMobile }: { isOpenOnMobile: boolean }) {
  const navigate = useNavigate();
  const { city } = useCity();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [isListOpen, setIsListOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const catalogQuery = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog, staleTime: Infinity });
  const suggestions: Suggestion[] = catalogQuery.data ? suggest(catalogQuery.data, city, query) : [];
  const showList = isListOpen && suggestions.length > 0;

  function search(term: string) {
    const name = term.trim();
    setIsListOpen(false);
    setHighlighted(-1);
    navigate(name ? `/events?name=${encodeURIComponent(name)}` : '/events', { viewTransition: true });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    search(highlighted >= 0 && showList ? suggestions[highlighted].title : query);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      setIsListOpen(false);
      setHighlighted(-1);
      return;
    }
    if (!showList || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    setHighlighted((index) => (index + step + suggestions.length) % suggestions.length);
  }

  function choose(suggestion: Suggestion) {
    setQuery(suggestion.title);
    search(suggestion.title);
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={`relative order-last w-full md:order-none md:flex md:w-auto md:max-w-xl md:flex-1 ${isOpenOnMobile ? 'flex' : 'hidden'}`}
    >
      <label htmlFor="site-search" className="sr-only">
        Search for events
      </label>
      <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted">
        <SearchIcon />
      </span>
      <input
        id="site-search"
        type="search"
        role="combobox"
        autoComplete="off"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && highlighted >= 0 ? `${listId}-${highlighted}` : undefined}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsListOpen(true);
          setHighlighted(-1);
        }}
        onFocus={() => setIsListOpen(true)}
        onBlur={() => window.setTimeout(() => setIsListOpen(false), 120)}
        onKeyDown={handleKeyDown}
        placeholder="Search for Movies, Events, Plays, Sports and Activities"
        className="min-h-10 w-full rounded-md border border-line bg-card pr-24 pl-10 text-sm transition focus:border-ink-muted"
      />
      <button
        type="submit"
        aria-label="Search events"
        className="absolute top-1 right-1 bottom-1 rounded px-3 text-sm font-medium text-ink-muted hover:bg-paper hover:text-ink"
      >
        Search
      </button>
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="fade-in absolute top-full right-0 left-0 z-30 mt-1 overflow-hidden rounded-lg bg-card py-1 shadow-xl ring-1 ring-black/5"
        >
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === highlighted}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(suggestion)}
              onMouseEnter={() => setHighlighted(index)}
              className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm ${
                index === highlighted ? 'bg-paper' : ''
              }`}
            >
              <span className="truncate">{suggestion.title}</span>
              <span className="shrink-0 text-xs text-ink-muted">{suggestion.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

function CityPicker() {
  const { city, setCity } = useCity();
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();

    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    function closeOnOutsideClick(event: MouseEvent) {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setIsOpen(false);
    }
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideClick);
    };
  }, [isOpen]);

  function close() {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  function choose(nextCity: string) {
    setCity(nextCity);
    close();
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Choose city, current city ${city}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-paper"
      >
        <span className="max-w-[4.5rem] truncate sm:max-w-24">{city}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m5 8 5 5 5-5" />
        </svg>
      </button>
      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Choose your city"
          className="assistant-panel fixed inset-x-3 top-16 z-40 rounded-xl bg-card p-4 shadow-2xl ring-1 ring-black/5 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[26rem]"
        >
          <p className="mb-3 text-center text-sm font-semibold text-ink-muted">Popular cities</p>
          <ul className="grid grid-cols-4 gap-2">
            {POPULAR_CITIES.map((popularCity, index) => (
              <li key={popularCity}>
                <button
                  type="button"
                  aria-pressed={popularCity === city}
                  onClick={() => choose(popularCity)}
                  className={`flex w-full flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-xs transition hover:bg-paper ${
                    popularCity === city ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <CityIcon variant={index} />
                  <span className="font-medium">{popularCity}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Simple original skyline glyphs; each city gets one of a few shapes so the grid is not uniform.
const SKYLINES = [
  'M4 28V14l6-4v18M10 28V8h8v20M18 28V12l6 3v13M2 28h28',
  'M4 28V18h5v10M9 28V10l5-5 5 5v18M19 28V16h7v12M2 28h28',
  'M5 28V12h6v16M11 28V6h3l1-3 1 3h3v22M19 28V14h7v14M2 28h28',
  'M4 28V20a4 4 0 0 1 8 0v8M12 28V9h8v19M20 28V17l6-3v14M2 28h28',
];

function CityIcon({ variant }: { variant: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
      <path d={SKYLINES[variant % SKYLINES.length]} />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="8.5" cy="8.5" r="6" />
      <path d="m13 13 5 5" />
    </svg>
  );
}
