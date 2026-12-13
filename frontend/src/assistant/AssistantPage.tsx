import { type FormEvent, useState } from 'react';
import { EventCard } from '../events/EventCard';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/QueryStates';
import { BookingProposalCard } from './BookingProposalCard';
import { CancellationProposalCard } from './CancellationProposalCard';
import { useAssistantConversation } from './useAssistantConversation';

const STARTERS = ['Find concerts in Pune', 'What can I book under ₹1,000?', 'What have I booked?'];

export function AssistantPage() {
  const [draft, setDraft] = useState('');
  const conversation = useAssistantConversation();
  const { messages, events, bookings, proposal, cancellation, confirmation, isPending, error } = conversation;

  function submit(message: string) {
    conversation.submit(message);
    setDraft('');
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(draft);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
      <section className="min-w-0">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stamp">Gemini, with guarded tools</p>
        <h1 className="text-2xl font-bold">Booking assistant</h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Ask for real events and prices. The assistant can prepare a booking, but only your Confirm booking click can buy tickets.
        </p>

        <div className="mt-6 rounded-xl bg-card p-4 shadow-ticket sm:p-6">
          {messages.length === 0 ? (
            <EmptyState>No messages yet.</EmptyState>
          ) : (
            <ol aria-label="Conversation" aria-live="polite" className="flex max-h-[28rem] flex-col gap-3 overflow-y-auto pr-1">
              {messages.map((message) => (
                <li
                  key={message.id}
                  className={`max-w-[88%] rounded border-2 px-4 py-3 ${
                    message.role === 'user' ? 'ml-auto border-ink bg-paper' : 'border-line bg-card'
                  }`}
                >
                  <p className="font-display text-sm font-semibold uppercase text-ink-muted">
                    {message.role === 'user' ? 'You' : 'Box Office assistant'}
                  </p>
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </li>
              ))}
            </ol>
          )}

          {error && <div className="mt-4"><Alert>{errorMessage(error)}</Alert></div>}
          {isPending && <p role="status" className="mt-4 text-ink-muted">Checking the box office…</p>}

          <form onSubmit={handleSubmit} className="mt-5">
            <label htmlFor="assistant-message" className="font-semibold">Message</label>
            <textarea
              id="assistant-message"
              rows={3}
              maxLength={2_000}
              value={draft}
              disabled={isPending}
              onChange={(event) => setDraft(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border border-line bg-card px-3 py-2"
            />
            <div className="mt-3 flex justify-end">
              <Button type="submit" variant="primary" disabled={isPending || !draft.trim()}>Send</Button>
            </div>
          </form>
        </div>
      </section>

      <aside aria-label="Assistant suggestions" className="min-w-0">
        <h2 className="text-lg font-bold">Try asking</h2>
        <div className="mt-3 flex flex-col gap-2">
          {STARTERS.map((starter) => (
            <Button key={starter} className="justify-start text-left" onClick={() => submit(starter)} disabled={isPending}>
              {starter}
            </Button>
          ))}
        </div>
      </aside>

      <div className="flex flex-col gap-4 lg:col-span-2">
        {confirmation && <Alert tone="success">{confirmation}</Alert>}
        {proposal && (
          <BookingProposalCard proposal={proposal} onCancel={conversation.dismissProposal} onBooked={conversation.finish} />
        )}
        {cancellation && (
          <CancellationProposalCard
            proposal={cancellation}
            onDismiss={conversation.dismissCancellation}
            onCancelled={conversation.finish}
          />
        )}
        {bookings && bookings.length > 0 && (
          <section aria-labelledby="assistant-bookings">
            <h2 id="assistant-bookings" className="text-xl font-bold">Your bookings</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {bookings.map((booking) => (
                <li key={booking.id} className="rounded-xl bg-card px-4 py-3 shadow-ticket">
                  <p className="font-semibold">{booking.event.name}</p>
                  <p className="text-sm text-ink-muted">
                    {booking.status === 'CANCELLED' ? 'Cancelled' : 'Confirmed'} · {formatDateTime(booking.event.startsAt)} ·{' '}
                    {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`} · {formatPrice(booking.totalInCents)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        {events && events.length > 0 && !proposal && (
          <section aria-labelledby="assistant-results" className="mt-6">
            <h2 id="assistant-results" className="text-xl font-bold">Events from this answer</h2>
            <ul className="mt-4 grid gap-4 lg:grid-cols-2">
              {events.map((event) => <li key={event.id}><EventCard event={event} /></li>)}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
