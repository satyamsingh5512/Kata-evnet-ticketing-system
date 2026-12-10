import type { TicketedEvent } from '../api/types';
import { Button } from '../ui/Button';
import { blockerLabels, getBookingBlocker } from './bookability';

export function BookButton({ event, onBook }: { event: TicketedEvent; onBook: () => void }) {
  const blocker = getBookingBlocker(event, new Date());

  return (
    <div className="flex items-center gap-3">
      {blocker && (
        <span className="-rotate-3 rounded border-2 border-stamp px-2 font-display text-lg font-bold uppercase text-stamp">
          {blockerLabels[blocker]}
        </span>
      )}
      <Button variant="primary" disabled={blocker !== null} onClick={onBook}>
        Book
      </Button>
    </div>
  );
}
