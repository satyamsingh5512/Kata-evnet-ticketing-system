import { Link, useParams } from 'react-router';
import { NotFoundPage } from '../layout/InfoPages';
import { CardRow, CardRowItem } from './CardRow';
import { formatDuration, formatPriceFrom, placeholderImage, similarMovies } from './catalog';
import { useCity } from './CityContext';
import { formatDateBadge } from './EventCard';
import { LazyImage } from './LazyImage';
import { MovieCard } from './MovieCard';
import { WithCatalog } from './useCatalog';

const primaryLinkClass =
  'inline-flex min-h-11 items-center rounded-lg bg-stamp px-5 font-semibold text-white transition hover:bg-stamp-dark';
const secondaryLinkClass =
  'inline-flex min-h-11 items-center rounded-lg border border-white/40 px-5 font-semibold text-white transition hover:border-white';

export function MovieDetailPage() {
  const { movieId } = useParams();
  const { city } = useCity();

  return (
    <WithCatalog>
      {(catalog) => {
        const movie = catalog.movies.find((candidate) => candidate.id === movieId);
        if (!movie) return <NotFoundPage />;
        const similar = similarMovies(catalog, movie, city);

        return (
          <div className="flex flex-col gap-10">
            <section className="fade-in relative -mx-4 overflow-hidden bg-night text-white sm:-mx-6 sm:rounded-xl lg:mx-0">
              <span aria-hidden="true" className="absolute inset-0 opacity-30">
                <LazyImage src={placeholderImage(movie.id, 1240, 500)} alt="" className="blur-sm" />
              </span>
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night via-night/90 to-night/40" />
              <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:p-10">
                <div className="relative aspect-[2/3] w-40 shrink-0 overflow-hidden rounded-xl shadow-2xl sm:w-56">
                  <LazyImage src={placeholderImage(movie.id, 400, 600)} alt={`Poster for ${movie.title}`} />
                </div>
                <div className="slide-in flex flex-col justify-center gap-3">
                  <h1 className="text-3xl leading-tight font-bold sm:text-4xl">{movie.title}</h1>
                  <p className="flex w-fit items-center gap-2 rounded-lg bg-white/10 px-3 py-2">
                    <span aria-hidden="true" className="text-accent">★</span>
                    <span className="font-semibold">{movie.rating.toFixed(1)}/10</span>
                    <span className="text-sm text-white/70">({movie.votes.toLocaleString('en-IN')} votes)</span>
                  </p>
                  <p className="text-sm text-white/80">
                    <span className="rounded bg-white/15 px-2 py-0.5">{movie.certificate}</span>
                    <span className="mx-2">·</span>
                    <span>{formatDuration(movie.durationMinutes)}</span>
                    <span className="mx-2">·</span>
                    {movie.genres.join(', ')}
                    <span className="mx-2">·</span>
                    {movie.language}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <Link to="/events" viewTransition className={primaryLinkClass}>
                      Find live events
                    </Link>
                    {movie.isPremiere && (
                      <Link to="/stream" viewTransition className={secondaryLinkClass}>
                        Watch on Stream
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section aria-labelledby="about-movie" className="max-w-3xl">
              <h2 id="about-movie" className="mb-2 text-xl font-bold">
                About the movie
              </h2>
              <p className="leading-relaxed text-ink-muted">{movie.synopsis}</p>
              <p className="mt-3 text-sm text-ink-muted">
                Movie listings are sample data for this demo, so there are no cinema showtimes to book.
              </p>
            </section>

            {similar.length > 0 && (
              <CardRow title="More like this" seeAllHref="/movies">
                {similar.map((other) => (
                  <CardRowItem key={other.id}>
                    <MovieCard movie={other} />
                  </CardRowItem>
                ))}
              </CardRow>
            )}
          </div>
        );
      }}
    </WithCatalog>
  );
}

export function ExperienceDetailPage() {
  const { experienceId } = useParams();

  return (
    <WithCatalog>
      {(catalog) => {
        const event = catalog.events.find((candidate) => candidate.id === experienceId);
        if (!event) return <NotFoundPage />;
        const related = catalog.events.filter((other) => other.row === event.row && other.id !== event.id).slice(0, 6);

        return (
          <div className="flex flex-col gap-10">
            <section className="fade-in grid gap-6 overflow-hidden rounded-xl bg-card shadow-ticket md:grid-cols-[2fr_3fr]">
              <div className="relative aspect-[4/3] md:aspect-auto">
                <LazyImage src={placeholderImage(event.id, 800, 600)} alt="" />
              </div>
              <div className="slide-in flex flex-col gap-3 p-6">
                <p className="text-xs font-semibold tracking-widest text-accent uppercase">{formatDateBadge(event.date)}</p>
                <h1 className="text-3xl leading-tight font-bold">{event.title}</h1>
                <p className="text-ink-muted">{event.venue}</p>
                <p className="text-lg font-semibold">{formatPriceFrom(event.priceFrom)}</p>
                <p className="leading-relaxed text-ink-muted">{event.description}</p>
                <div className="mt-2">
                  <Link to={`/events?name=${encodeURIComponent(event.title)}`} viewTransition className={primaryLinkClass}>
                    Book tickets
                  </Link>
                </div>
                <p className="text-xs text-ink-muted">Booking opens the live events list, where seats are checked and held for you.</p>
              </div>
            </section>

            {related.length > 0 && (
              <section aria-labelledby="related-heading">
                <h2 id="related-heading" className="mb-3 text-xl font-bold">
                  You might also like
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((other) => (
                    <li key={other.id}>
                      <Link
                        to={`/experiences/${other.id}`}
                        viewTransition
                        className="flex items-center justify-between gap-3 rounded-xl bg-card px-4 py-3 shadow-ticket transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <span className="font-semibold">{other.title}</span>
                        <span className="shrink-0 text-sm text-ink-muted">{formatDateBadge(other.date)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }}
    </WithCatalog>
  );
}

export function ActivityDetailPage() {
  const { activityId } = useParams();
  const { city } = useCity();

  return (
    <WithCatalog>
      {(catalog) => {
        const activity = catalog.activities.find((candidate) => candidate.id === activityId);
        if (!activity) return <NotFoundPage />;

        return (
          <div className="flex flex-col gap-8">
            <section className="fade-in relative -mx-4 overflow-hidden text-white sm:-mx-6 sm:rounded-xl lg:mx-0">
              <div className="relative aspect-[21/9] min-h-48">
                <LazyImage src={placeholderImage(activity.imageSeed, 1240, 530)} alt="" />
                <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 to-black/10" />
                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
                  <h1 className="text-3xl font-bold sm:text-4xl">{activity.label}</h1>
                  <p className="mt-1 text-white/85">{activity.description}</p>
                </div>
              </div>
            </section>
            <section aria-labelledby="places-heading">
              <h2 id="places-heading" className="mb-3 text-xl font-bold">
                Places in {city}
              </h2>
              <ul className="grid gap-4 sm:grid-cols-3">
                {activity.places.map((place) => (
                  <li key={place.name} className="reveal rounded-xl bg-card p-4 shadow-ticket">
                    <p className="font-semibold">{place.name}</p>
                    <p className="text-sm text-ink-muted">{formatPriceFrom(place.priceFrom)}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-ink-muted">
                These places are sample listings. For bookable plans, see{' '}
                <Link to="/events" className="font-medium text-stamp underline underline-offset-4">
                  live events
                </Link>
                .
              </p>
            </section>
            <section aria-labelledby="more-activities">
              <h2 id="more-activities" className="mb-3 text-xl font-bold">
                More to explore
              </h2>
              <ul className="flex flex-wrap gap-2">
                {catalog.activities
                  .filter((other) => other.id !== activity.id)
                  .map((other) => (
                    <li key={other.id}>
                      <Link
                        to={`/activities/${other.id}`}
                        viewTransition
                        className="inline-flex min-h-10 items-center rounded-full border border-line bg-card px-4 text-sm transition hover:border-accent hover:text-stamp"
                      >
                        {other.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          </div>
        );
      }}
    </WithCatalog>
  );
}
