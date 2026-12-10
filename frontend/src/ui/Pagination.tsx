import { Button } from './Button';

interface PaginationProps {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous page
      </Button>
      <span className="font-semibold">
        Page {page} of {pageCount}
      </span>
      <Button onClick={() => onChange(page + 1)} disabled={page >= pageCount}>
        Next page
      </Button>
    </nav>
  );
}
