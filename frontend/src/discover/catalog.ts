// Mock discovery data for the landing page. Movies, ratings and these events are made up and
// are not bookable; the real, bookable events come from the API on /events.

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  imageSeed: string;
}

export interface Movie {
  id: string;
  title: string;
  genres: string[];
  language: string;
  certificate: string;
  rating: number;
  votes: number;
  isPremiere: boolean;
  cities: string[];
  synopsis: string;
  durationMinutes: number;
}

export interface LiveCategory {
  id: string;
  label: string;
  count: string;
  href: string;
  imageSeed: string;
}

export type EventRow = 'laughter' | 'outdoor' | 'sports';

export interface DiscoverEvent {
  id: string;
  row: EventRow;
  title: string;
  venue: string;
  date: string;
  priceFrom: number;
  cities: string[];
  category: 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
  description: string;
}

export interface Activity {
  id: string;
  label: string;
  imageSeed: string;
  description: string;
  places: { name: string; priceFrom: number }[];
}

export interface Offer {
  id: string;
  title: string;
  detail: string;
  code: string;
}

export interface Catalog {
  cities: string[];
  heroSlides: HeroSlide[];
  movies: Movie[];
  liveCategories: LiveCategory[];
  events: DiscoverEvent[];
  activities: Activity[];
  offers: Offer[];
}

export interface CitySelection {
  movies: Movie[];
  premieres: Movie[];
  laughter: DiscoverEvent[];
  outdoor: DiscoverEvent[];
  sports: DiscoverEvent[];
}

// A dynamic import puts the JSON in its own chunk, so the page really waits for it on first load
// and the skeletons have something to cover.
export async function loadCatalog(): Promise<Catalog> {
  const module = await import('./catalog.json');
  return module.default as Catalog;
}

export function selectForCity(catalog: Catalog, city: string): CitySelection {
  const movies = catalog.movies.filter((movie) => movie.cities.includes(city));
  const events = catalog.events.filter((event) => event.cities.includes(city));
  return {
    movies: movies.filter((movie) => !movie.isPremiere),
    premieres: movies.filter((movie) => movie.isPremiere),
    laughter: events.filter((event) => event.row === 'laughter'),
    outdoor: events.filter((event) => event.row === 'outdoor'),
    sports: events.filter((event) => event.row === 'sports'),
  };
}

export interface Suggestion {
  id: string;
  title: string;
  kind: 'Movie' | 'Event';
}

const SUGGESTION_LIMIT = 6;

export function suggest(catalog: Catalog, city: string, query: string): Suggestion[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const { movies, premieres, laughter, outdoor, sports } = selectForCity(catalog, city);
  const candidates: Suggestion[] = [
    ...[...movies, ...premieres].map((movie) => ({ id: movie.id, title: movie.title, kind: 'Movie' as const })),
    ...[...laughter, ...outdoor, ...sports].map((event) => ({ id: event.id, title: event.title, kind: 'Event' as const })),
  ];
  return candidates.filter((candidate) => candidate.title.toLowerCase().includes(needle)).slice(0, SUGGESTION_LIMIT);
}

// Seeded placeholder photos from Picsum (Unsplash-licensed), so each card keeps the same picture.
export function placeholderImage(seed: string, width: number, height: number): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`;
}

export function formatVotes(votes: number): string {
  if (votes >= 1000) return `${Math.round(votes / 100) / 10}K Votes`.replace('.0K', 'K');
  return `${votes} Votes`;
}

export function formatPriceFrom(rupees: number): string {
  return rupees === 0 ? 'Free' : `₹${rupees.toLocaleString('en-IN')} onwards`;
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

// Movies that share a genre, best rated first, excluding the movie itself.
export function similarMovies(catalog: Catalog, movie: Movie, city: string): Movie[] {
  return catalog.movies
    .filter((other) => other.id !== movie.id && other.cities.includes(city))
    .filter((other) => other.genres.some((genre) => movie.genres.includes(genre)))
    .sort((first, second) => second.rating - first.rating)
    .slice(0, 10);
}
