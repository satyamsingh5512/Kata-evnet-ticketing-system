import { Link } from 'react-router';
import { useCity } from '../discover/CityContext';
import { Brand } from '../ui/Brand';

const SOCIAL = [
  { label: 'Box Office on Instagram', href: 'https://www.instagram.com/', path: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5-1.5h.01' },
  { label: 'Box Office on YouTube', href: 'https://www.youtube.com/', path: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8Zm7 1v6l5-3-5-3Z' },
  { label: 'Box Office on LinkedIn', href: 'https://www.linkedin.com/', path: 'M4 9h4v11H4zM6 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm5 5h4v1.6A4 4 0 0 1 20 13v7h-4v-6a2 2 0 0 0-4 0v6h-1V9Z' },
  { label: 'Box Office on X', href: 'https://x.com/', path: 'M4 4l16 16M20 4 4 20' },
];

export function Footer() {
  const { city } = useCity();
  const columns = [
    {
      title: `Movies in ${city}`,
      links: [
        { label: `Movies in ${city}`, to: '/movies' },
        { label: 'Upcoming Movies', to: '/movies' },
        { label: 'Premieres', to: '/stream' },
        { label: 'Offers', to: '/offers' },
      ],
    },
    {
      title: `Events in ${city}`,
      links: [
        { label: 'Concerts', to: '/events?category=CONCERT' },
        { label: 'Comedy and theatre', to: '/events?category=THEATRE' },
        { label: 'Sports', to: '/events?category=SPORTS' },
        { label: 'Workshops', to: '/events?category=CONFERENCE' },
        { label: 'List your show', to: '/list-your-show' },
      ],
    },
    {
      title: 'Help',
      links: [
        { label: 'About Box Office', to: '/about' },
        { label: 'Help and support', to: '/help' },
        { label: 'Corporates', to: '/corporates' },
        { label: 'Gift Cards', to: '/gift-cards' },
        { label: 'Terms', to: '/terms' },
        { label: 'Privacy', to: '/privacy' },
      ],
    },
  ];

  return (
    <footer className="mt-12 bg-footer pb-16 text-white/60 md:pb-0">
      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <Brand inverted />
          <ul className="flex gap-3">
            {SOCIAL.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-accent hover:text-white"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={social.path} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-8 py-8 sm:grid-cols-3">
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="mb-3 text-xs font-semibold tracking-wider text-white/90 uppercase">{column.title}</p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="border-t border-white/10 pt-6 text-xs leading-relaxed">
          <p>
            Box Office helps you find what to do in {city} this week: films in cinemas, stand-up nights, concerts, matches,
            workshops and weekend plans for the family. Pick a city, browse by category and book seats for live events in a
            few taps. Movie listings and ratings on this page are sample data for a demo.
          </p>
          <p className="mt-4">© 2026 Box Office. Built for the Incubyte ticket booking kata.</p>
        </div>
      </div>
    </footer>
  );
}
