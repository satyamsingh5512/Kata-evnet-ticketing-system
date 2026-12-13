import { type FormEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import type { BookingWithEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from '../ui/Alert';
import { BookingProposalCard } from './BookingProposalCard';
import { CancellationProposalCard } from './CancellationProposalCard';
import { useAssistantConversation } from './useAssistantConversation';

const STARTERS = ['What have I booked?', 'Cancel my latest booking', 'Find concerts this weekend'];

export function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const conversation = useAssistantConversation();
  const launcherRef = useRef<HTMLButtonElement>(null);

  // Stable, so the panel's Escape listener is not re-attached on every render.
  const close = useCallback(() => {
    setIsOpen(false);
    launcherRef.current?.focus();
  }, []);

  return (
    <>
      {isOpen && <AssistantPanel conversation={conversation} onClose={close} />}
      <button
        ref={launcherRef}
        type="button"
        aria-label={isOpen ? 'Close booking assistant' : 'Open booking assistant'}
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="fixed right-5 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-stamp text-white shadow-xl transition duration-300 hover:scale-110 hover:bg-stamp-dark active:scale-95 md:bottom-5"
      >
        {!isOpen && <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-stamp/40 [animation-iteration-count:3]" />}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="relative h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2">
          {isOpen ? (
            <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
          ) : (
            <path d="M4 5h16v11H9l-5 4V5Z M8 10h8 M8 13h5" strokeLinecap="round" strokeLinejoin="round" />
          )}
        </svg>
      </button>
    </>
  );
}

type Conversation = ReturnType<typeof useAssistantConversation>;

function AssistantPanel({ conversation, onClose }: { conversation: Conversation; onClose: () => void }) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);
  const { messages, bookings, proposal, cancellation, confirmation, isPending, error } = conversation;

  useEffect(() => inputRef.current?.focus(), []);

  // Escape closes from anywhere, since the disabled composer drops focus while a reply loads.
  useEffect(() => {
    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  useEffect(() => {
    if (!isPending) inputRef.current?.focus();
  }, [isPending]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length, bookings, proposal, cancellation, confirmation, isPending]);

  function send(message: string) {
    conversation.submit(message);
    setDraft('');
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  // Enter sends, Shift+Enter adds a new line, the way most chat boxes work.
  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Booking assistant"
      className="assistant-panel fixed right-3 bottom-36 left-3 z-40 flex max-h-[min(36rem,calc(100vh-11rem))] flex-col overflow-hidden rounded-2xl bg-card shadow-2xl ring-1 ring-black/5 sm:left-auto sm:w-[26rem] md:bottom-24 md:max-h-[min(36rem,calc(100vh-8rem))]"
    >
      <header className="flex items-center gap-3 bg-night px-4 py-3 text-white">
        <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-stamp font-bold">
          B
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-tight font-semibold">Booking assistant</p>
          <p className="text-xs text-white/60">Book, check or cancel. Nothing changes until you confirm.</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-xl hover:bg-white/10"
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {messages.length === 0 ? (
          <Welcome onPick={send} isDisabled={isPending} />
        ) : (
          <ol aria-label="Conversation" aria-live="polite" className="flex flex-col gap-2">
            {messages.map((message) => (
              <li
                key={message.id}
                className={`slide-in max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                  message.role === 'user' ? 'ml-auto rounded-br-sm bg-stamp text-white' : 'rounded-bl-sm bg-paper'
                }`}
              >
                {message.text}
              </li>
            ))}
          </ol>
        )}

        {isPending && <TypingIndicator />}
        {error && (
          <div className="mt-3">
            <Alert>{errorMessage(error)}</Alert>
          </div>
        )}

        <div className="mt-3 flex flex-col gap-3">
          {confirmation && <Alert tone="success">{confirmation}</Alert>}
          {bookings && bookings.length > 0 && <BookingsSummary bookings={bookings} />}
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
        </div>
        <div ref={transcriptEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-line px-3 py-3">
        <label htmlFor="widget-message" className="sr-only">
          Message
        </label>
        <textarea
          id="widget-message"
          ref={inputRef}
          rows={1}
          maxLength={2_000}
          value={draft}
          disabled={isPending}
          placeholder="Ask to book, check or cancel"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleComposerKeyDown}
          className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-line bg-paper px-3 py-2 text-sm"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={isPending || !draft.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stamp text-white transition hover:bg-stamp-dark disabled:bg-line disabled:text-ink-muted"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
            <path d="M3 10 17 3l-4 14-3-6-7-1Z" />
          </svg>
        </button>
      </form>
    </div>
  );
}

function Welcome({ onPick, isDisabled }: { onPick: (message: string) => void; isDisabled: boolean }) {
  return (
    <div className="fade-in">
      <p className="text-sm text-ink-muted">
        Hi! I can find events, book seats, show your bookings and cancel one for you. You always confirm the final step.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {STARTERS.map((starter) => (
          <button
            key={starter}
            type="button"
            disabled={isDisabled}
            onClick={() => onPick(starter)}
            className="rounded-full border border-line px-3 py-1.5 text-sm transition hover:border-stamp hover:text-stamp"
          >
            {starter}
          </button>
        ))}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <p role="status" className="mt-2 inline-flex items-center gap-1 rounded-2xl rounded-bl-sm bg-paper px-3 py-2">
      <span className="sr-only">Checking the box office</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </p>
  );
}

function BookingsSummary({ bookings }: { bookings: BookingWithEvent[] }) {
  return (
    <ul aria-label="Your bookings" className="slide-in flex flex-col gap-2">
      {bookings.map((booking) => {
        const isCancelled = booking.status === 'CANCELLED';
        return (
          <li key={booking.id} className="rounded-xl border border-line px-3 py-2 text-sm">
            <div className="flex items-start justify-between gap-2">
              <p className={`font-semibold ${isCancelled ? 'text-ink-muted line-through' : ''}`}>{booking.event.name}</p>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  isCancelled ? 'bg-paper text-ink-muted' : 'bg-ok/10 text-ok'
                }`}
              >
                {isCancelled ? 'Cancelled' : 'Confirmed'}
              </span>
            </div>
            <p className="text-ink-muted">
              {formatDateTime(booking.event.startsAt)} · {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`} ·{' '}
              {formatPrice(booking.totalInCents)}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
