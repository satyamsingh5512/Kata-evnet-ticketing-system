import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useRef, useState } from 'react';
import { EventCard } from '../events/EventCard';
import { errorMessage } from '../lib/errors';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/QueryStates';
import {
  sendAssistantMessage,
  type AssistantAnswer,
  type AssistantHistoryMessage,
  type BookingProposal,
} from './api';
import { BookingProposalCard } from './BookingProposalCard';

interface ConversationMessage extends AssistantHistoryMessage {
  id: number;
}

const STARTERS = ['Find concerts in Pune', 'What can I book under ₹1,000?', 'Show theatre events this weekend'];

export function AssistantPage() {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [events, setEvents] = useState<AssistantAnswer['events']>();
  const [proposal, setProposal] = useState<BookingProposal>();
  const [confirmation, setConfirmation] = useState<string>();
  const nextId = useRef(1);

  const assistant = useMutation({
    mutationFn: ({ message, history }: { message: string; history: AssistantHistoryMessage[] }) =>
      sendAssistantMessage(message, history),
    onSuccess: (answer) => {
      setMessages((current) => [...current, { id: nextId.current++, role: 'assistant', text: answer.message }]);
      setEvents(answer.events);
      setProposal(answer.bookingProposal);
    },
  });

  function submit(message: string) {
    const cleanMessage = message.trim();
    if (!cleanMessage || assistant.isPending) return;
    const history = messages.map(({ role, text }) => ({ role, text })).slice(-12);
    setMessages((current) => [...current, { id: nextId.current++, role: 'user', text: cleanMessage }]);
    setDraft('');
    setConfirmation(undefined);
    assistant.mutate({ message: cleanMessage, history });
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(draft);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
      <section className="min-w-0">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stamp">Gemini, with guarded tools</p>
        <h1 className="font-display text-5xl font-bold uppercase">Booking assistant</h1>
        <p className="mt-2 max-w-2xl text-ink-muted">
          Ask for real events and prices. The assistant can prepare a booking, but only your Confirm booking click can buy tickets.
        </p>

        <div className="mt-6 rounded-md border-2 border-ink bg-card p-4 shadow-ticket sm:p-6">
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

          {assistant.isError && <div className="mt-4"><Alert>{errorMessage(assistant.error)}</Alert></div>}
          {assistant.isPending && <p role="status" className="mt-4 text-ink-muted">Checking the box office…</p>}

          <form onSubmit={handleSubmit} className="mt-5">
            <label htmlFor="assistant-message" className="font-semibold">Message</label>
            <textarea
              id="assistant-message"
              rows={3}
              maxLength={2_000}
              value={draft}
              disabled={assistant.isPending}
              onChange={(event) => setDraft(event.target.value)}
              className="mt-1 w-full resize-y rounded border-2 border-ink/70 bg-card px-3 py-2"
            />
            <div className="mt-3 flex justify-end">
              <Button type="submit" variant="primary" disabled={assistant.isPending || !draft.trim()}>Send</Button>
            </div>
          </form>
        </div>
      </section>

      <aside aria-label="Assistant suggestions" className="min-w-0">
        <h2 className="font-display text-2xl font-bold uppercase">Try asking</h2>
        <div className="mt-3 flex flex-col gap-2">
          {STARTERS.map((starter) => (
            <Button key={starter} className="justify-start text-left" onClick={() => submit(starter)} disabled={assistant.isPending}>
              {starter}
            </Button>
          ))}
        </div>
      </aside>

      <div className="lg:col-span-2">
        {confirmation && <Alert tone="success">{confirmation}</Alert>}
        {proposal && (
          <BookingProposalCard
            proposal={proposal}
            onCancel={() => setProposal(undefined)}
            onBooked={(message) => {
              setProposal(undefined);
              setConfirmation(message);
            }}
          />
        )}
        {events && events.length > 0 && !proposal && (
          <section aria-labelledby="assistant-results" className="mt-6">
            <h2 id="assistant-results" className="font-display text-3xl font-bold uppercase">Events from this answer</h2>
            <ul className="mt-4 grid gap-4 lg:grid-cols-2">
              {events.map((event) => <li key={event.id}><EventCard event={event} /></li>)}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
