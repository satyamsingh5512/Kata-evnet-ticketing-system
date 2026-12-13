import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { ActivityGrid, PromoBanner } from '../discover/ActivityGrid';
import { CardRow, CardRowItem, ROW_CARD_WIDTH } from '../discover/CardRow';
import { type Catalog, type DiscoverEvent, loadCatalog, selectForCity } from '../discover/catalog';
import { useCity } from '../discover/CityContext';
import { EventCard, LiveCategoryCard } from '../discover/EventCard';
import { HeroCarousel } from '../discover/HeroCarousel';
import { SkeletonRow } from '../discover/LazyImage';
import { MovieCard } from '../discover/MovieCard';
import { errorMessage } from '../lib/errors';
import { ErrorState } from '../ui/QueryStates';
import { RecommendedEvents } from './RecommendedEvents';

export function HomePage() {
  const { city } = useCity();
  const catalogQuery = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog, staleTime: Infinity });

  if (catalogQuery.isPending) return <HomeSkeleton />;
  if (catalogQuery.isError) {
    return (
      <ErrorState message={`Could not load what's on. ${errorMessage(catalogQuery.error)}`} onRetry={() => catalogQuery.refetch()} />
    );
  }
  return <CityHome catalog={catalogQuery.data} city={city} />;
}

function CityHome({ catalog, city }: { catalog: Catalog; city: string }) {
  const { user } = useAuth();
  const { movies, premieres, laughter, outdoor, sports } = selectForCity(catalog, city);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="-mb-6 text-lg font-semibold text-ink-muted">
        What&apos;s on in <span className="text-ink">{city}</span>
      </h1>
      <HeroCarousel slides={catalog.heroSlides} />

      <CardRow title="Recommended Movies" seeAllHref="/movies">
        {movies.map((movie) => (
          <CardRowItem key={movie.id}>
            <MovieCard movie={movie} />
          </CardRowItem>
        ))}
      </CardRow>

      {user && <RecommendedEvents />}

      <PromoBanner city={city} />

      <CardRow title="The Best of Live Events" seeAllHref="/events">
        {catalog.liveCategories.map((category) => (
          <CardRowItem key={category.id}>
            <LiveCategoryCard category={category} />
          </CardRowItem>
        ))}
      </CardRow>

      <EventRow title="Laughter Therapy" events={laughter} seeAllHref="/events?category=THEATRE" />

      <div className="-mx-4 bg-night px-4 py-8 sm:-mx-6 sm:rounded-xl sm:px-6 lg:mx-0">
        <p className="mb-1 text-xs font-semibold tracking-widest text-accent">BOX OFFICE STREAM</p>
        <CardRow title="Premieres" tone="dark">
          {premieres.map((movie) => (
            <CardRowItem key={movie.id}>
              <MovieCard movie={movie} tone="dark" />
            </CardRowItem>
          ))}
        </CardRow>
      </div>

      <EventRow title="Outdoor Events" events={outdoor} seeAllHref="/events" />
      <EventRow title="Top Games & Sports" events={sports} seeAllHref="/events?category=SPORTS" />
      <ActivityGrid activities={catalog.activities} />
    </div>
  );
}

function EventRow({ title, events, seeAllHref }: { title: string; events: DiscoverEvent[]; seeAllHref: string }) {
  return (
    <CardRow title={title} seeAllHref={seeAllHref}>
      {events.map((event) => (
        <CardRowItem key={event.id}>
          <EventCard event={event} />
        </CardRowItem>
      ))}
    </CardRow>
  );
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-10">
      <p role="status" className="sr-only">
        Loading recommendations
      </p>
      <div aria-hidden="true" className="shimmer mx-auto aspect-[16/9] w-[90%] rounded-xl bg-line sm:aspect-[21/8] md:w-[84%]" />
      {[0, 1, 2].map((row) => (
        <div key={row}>
          <div aria-hidden="true" className="shimmer mb-3 h-6 w-48 rounded bg-line" />
          <SkeletonRow cardClassName={ROW_CARD_WIDTH} />
        </div>
      ))}
    </div>
  );
}
