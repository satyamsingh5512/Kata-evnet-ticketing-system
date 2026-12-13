import type { TicketedEvent } from '../api/types';
import { Button } from '../ui/Button';
import { blockerLabels, getBookingBlocker } from './bookability';

export function BookButton({ event, onBook }: { event: TicketedEvent; onBook: () => void }) {
  const blocker = getBookingBlocker(event, new Date());

  return (
    <div className="flex flex-wrap items-center gap-2">
      {blocker && (
        <span className="rounded border border-stamp px-2 text-sm font-semibold text-stamp">
          {blockerLabels[blocker]}
        </span>
      )}
      <Button variant="primary" disabled={blocker !== null} onClick={onBook}>
        Book
      </Button>
    </div>
  );
}
