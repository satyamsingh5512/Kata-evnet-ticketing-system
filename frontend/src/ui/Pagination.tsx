import { Button } from './Button';

interface PaginationProps {
  page: number;
  pageCount: number;
  // The server stopped counting, so there may be pages beyond pageCount.
  hasMorePages?: boolean;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, hasMorePages = false, onChange }: PaginationProps) {
  if (pageCount <= 1 && !hasMorePages) return null;
  const isLastPage = page >= pageCount && !hasMorePages;

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous page
      </Button>
      <span className="font-semibold">
        Page {page} of {Math.max(page, pageCount)}
        {hasMorePages ? '+' : ''}
      </span>
      <Button onClick={() => onChange(page + 1)} disabled={isLastPage}>
        Next page
      </Button>
    </nav>
  );
}
