import { useQuery } from '@tanstack/react-query';
import { errorMessage } from '../lib/errors';
import { ErrorState } from '../ui/QueryStates';
import { loadCatalog, selectForCity } from './catalog';
import { useCity } from './CityContext';
import { SkeletonRow } from './LazyImage';
import { MovieCard } from './MovieCard';

export function MoviesPage() {
  const { city } = useCity();
  const catalogQuery = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog, staleTime: Infinity });

  if (catalogQuery.isPending) {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          Loading movies
        </p>
        <SkeletonRow cardClassName="w-[42%] sm:w-[30%] md:w-[23%] lg:w-[18.6%]" />
      </div>
    );
  }
  if (catalogQuery.isError) {
    return <ErrorState message={`Could not load movies. ${errorMessage(catalogQuery.error)}`} onRetry={() => catalogQuery.refetch()} />;
  }

  const { movies, premieres } = selectForCity(catalogQuery.data, city);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Movies in {city}</h1>
        <p className="text-sm text-ink-muted">Sample listings for the demo. Live events can be booked from the Events page.</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {[...movies, ...premieres].map((movie) => (
          <li key={movie.id} className="reveal">
            <MovieCard movie={movie} />
          </li>
        ))}
      </ul>
    </div>
  );
}
