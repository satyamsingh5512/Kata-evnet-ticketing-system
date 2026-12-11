import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

const event = anEvent({ id: 'event-1', name: 'Rock Night', priceInCents: 150000, seatsAvailable: 5 });

async function send(message: string) {
  await userEvent.type(screen.getByLabelText('Message'), message);
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
}

describe('Booking assistant page', () => {
  beforeEach(() => signInAs());

  it('is linked from the protected navigation and starts with useful prompts', async () => {
    fakeApi({ 'GET /api/events/search': { body: { items: [], total: 0, isTotalCapped: false, page: 1, pageSize: 5 } } });
    renderApp('/');

    await userEvent.click(screen.getByRole('link', { name: 'Assistant' }));

    expect(await screen.findByRole('heading', { name: 'Booking assistant' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Find concerts in Pune' })).toBeInTheDocument();
    expect(screen.getByText('No messages yet.')).toBeInTheDocument();
  });

  it('sends bounded conversation history and displays the answer and real events', async () => {
    const api = fakeApi({
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'Rock Night has five seats left.', events: [event] },
      },
    });
    renderApp('/assistant');

    await send('Find rock concerts');

    expect(await screen.findByText('Rock Night has five seats left.')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Rock Night' })).toBeInTheDocument();
    expect(api.requests[0].body).toEqual({ message: 'Find rock concerts', history: [] });
  });

  it('does not book a proposal until the user explicitly confirms it', async () => {
    const api = fakeApi({
      'POST /api/assistant/messages': {
        status: 201,
        body: {
          message: 'Review this before confirming.',
          bookingProposal: { event, tickets: 2, totalInCents: 300000 },
        },
      },
      'POST /api/assistant/bookings/confirm': {
        status: 201,
        body: { id: 'booking-1', eventId: event.id, tickets: 2, totalInCents: 300000, status: 'CONFIRMED' },
      },
    });
    renderApp('/assistant');

    await send('Book two tickets for Rock Night');
    const proposal = await screen.findByRole('region', { name: 'Booking proposal' });
    expect(within(proposal).getByText('₹3,000')).toBeInTheDocument();
    expect(api.requests.filter((request) => request.path.endsWith('/confirm'))).toHaveLength(0);

    await userEvent.click(within(proposal).getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night');
    expect(api.requests.find((request) => request.path.endsWith('/confirm'))?.body).toEqual({ eventId: event.id, tickets: 2 });
  });

  it('discards a proposal without booking', async () => {
    const api = fakeApi({
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'Review it.', bookingProposal: { event, tickets: 1, totalInCents: 150000 } },
      },
    });
    renderApp('/assistant');

    await send('Book one');
    const proposal = await screen.findByRole('region', { name: 'Booking proposal' });
    await userEvent.click(within(proposal).getByRole('button', { name: 'Cancel proposal' }));

    expect(screen.queryByRole('region', { name: 'Booking proposal' })).toBeNull();
    expect(api.requests.filter((request) => request.path.endsWith('/confirm'))).toHaveLength(0);
  });

  it('keeps the proposal and shows the backend reason when confirmation fails', async () => {
    fakeApi({
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'Review it.', bookingProposal: { event, tickets: 2, totalInCents: 300000 } },
      },
      'POST /api/assistant/bookings/confirm': {
        status: 409,
        body: { message: 'Only 1 seat is left for this event' },
      },
    });
    renderApp('/assistant');

    await send('Book two');
    const proposal = await screen.findByRole('region', { name: 'Booking proposal' });
    await userEvent.click(within(proposal).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(proposal).findByRole('alert')).toHaveTextContent('Only 1 seat is left for this event');
    expect(within(proposal).getByRole('button', { name: 'Confirm booking' })).toBeEnabled();
  });

  it('shows an assistant error without losing the typed conversation', async () => {
    fakeApi({
      'POST /api/assistant/messages': {
        status: 503,
        body: { message: 'The booking assistant is not configured. Set GEMINI_API_KEY on the API.' },
      },
    });
    renderApp('/assistant');

    await send('Find theatre events');

    expect(await screen.findByRole('alert')).toHaveTextContent('not configured');
    expect(screen.getByText('Find theatre events')).toBeInTheDocument();
  });
});
