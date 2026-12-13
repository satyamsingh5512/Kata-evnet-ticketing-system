import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { BookingWithEvent, TicketedEvent } from '../api/types';
import {
  sendAssistantMessage,
  type AssistantHistoryMessage,
  type BookingProposal,
  type CancellationProposal,
} from './api';

export interface ConversationMessage extends AssistantHistoryMessage {
  id: number;
}

const HISTORY_LIMIT = 12;

// Shared by the assistant page and the corner widget. State lives with the caller, so the widget
// keeps its conversation while the panel is closed.
export function useAssistantConversation() {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [events, setEvents] = useState<TicketedEvent[]>();
  const [bookings, setBookings] = useState<BookingWithEvent[]>();
  const [proposal, setProposal] = useState<BookingProposal>();
  const [cancellation, setCancellation] = useState<CancellationProposal>();
  const [confirmation, setConfirmation] = useState<string>();
  const nextId = useRef(1);

  const assistant = useMutation({
    mutationFn: ({ message, history }: { message: string; history: AssistantHistoryMessage[] }) =>
      sendAssistantMessage(message, history),
    onSuccess: (answer) => {
      setMessages((current) => [...current, { id: nextId.current++, role: 'assistant', text: answer.message }]);
      setEvents(answer.events);
      setBookings(answer.bookings);
      setProposal(answer.bookingProposal);
      setCancellation(answer.cancellationProposal);
    },
  });

  function submit(message: string) {
    const cleanMessage = message.trim();
    if (!cleanMessage || assistant.isPending) return;
    const history = messages.map(({ role, text }) => ({ role, text })).slice(-HISTORY_LIMIT);
    setMessages((current) => [...current, { id: nextId.current++, role: 'user', text: cleanMessage }]);
    setConfirmation(undefined);
    assistant.mutate({ message: cleanMessage, history });
  }

  function finish(message: string) {
    setProposal(undefined);
    setCancellation(undefined);
    setBookings(undefined);
    setConfirmation(message);
  }

  return {
    messages,
    events,
    bookings,
    proposal,
    cancellation,
    confirmation,
    isPending: assistant.isPending,
    error: assistant.isError ? assistant.error : undefined,
    submit,
    finish,
    dismissProposal: () => setProposal(undefined),
    dismissCancellation: () => setCancellation(undefined),
  };
}
