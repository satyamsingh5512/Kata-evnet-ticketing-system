import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { errorMessage } from '../lib/errors';
import { ErrorState } from '../ui/QueryStates';
import { type Catalog, loadCatalog } from './catalog';
import { SkeletonRow } from './LazyImage';

export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: loadCatalog, staleTime: Infinity });
}

// Loading and error states for any page built from the mock catalog.
export function WithCatalog({ children }: { children: (catalog: Catalog) => ReactNode }) {
  const catalogQuery = useCatalog();

  if (catalogQuery.isPending) {
    return (
      <div aria-busy="true">
        <p role="status" className="sr-only">
          Loading
        </p>
        <div aria-hidden="true" className="shimmer mb-4 h-8 w-64 rounded bg-line" />
        <SkeletonRow cardClassName="w-[42%] sm:w-[30%] md:w-[23%] lg:w-[18.6%]" />
      </div>
    );
  }
  if (catalogQuery.isError) {
    return <ErrorState message={`Could not load this page. ${errorMessage(catalogQuery.error)}`} onRetry={() => catalogQuery.refetch()} />;
  }
  return <>{children(catalogQuery.data)}</>;
}
