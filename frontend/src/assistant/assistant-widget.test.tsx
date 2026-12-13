import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

const event = anEvent({ id: 'event-1', name: 'Rock Night', priceInCents: 150000 });
const booking = {
  id: 'booking-1',
  eventId: event.id,
  tickets: 2,
  totalInCents: 300000,
  status: 'CONFIRMED',
  bookedAt: '2026-12-01T10:00:00.000Z',
  event,
};

async function openWidget() {
  await userEvent.click(await screen.findByRole('button', { name: 'Open booking assistant' }));
  return screen.getByRole('dialog', { name: 'Booking assistant' });
}

async function send(panel: HTMLElement, message: string) {
  await userEvent.type(within(panel).getByLabelText('Message'), message);
  await userEvent.click(within(panel).getByRole('button', { name: 'Send' }));
}

describe('Assistant widget', () => {
  it('is not offered to signed-out visitors', async () => {
    fakeApi({});
    renderApp('/');

    await screen.findByRole('heading', { name: 'Live events, booked in a minute' });
    expect(screen.queryByRole('button', { name: 'Open booking assistant' })).toBeNull();
  });

  it('is not shown on the full assistant page', async () => {
    signInAs();
    fakeApi({});
    renderApp('/assistant');

    await screen.findByRole('heading', { name: 'Booking assistant' });
    expect(screen.queryByRole('button', { name: 'Open booking assistant' })).toBeNull();
  });

  it('opens from the corner button, closes with Escape and keeps the conversation', async () => {
    signInAs();
    fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/assistant/messages': { status: 201, body: { message: 'Here is what is on.' } },
    });
    renderApp('/events');

    const panel = await openWidget();
    await send(panel, 'What is on?');
    expect(await within(panel).findByText('Here is what is on.')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Booking assistant' })).toBeNull();

    const reopened = await openWidget();
    expect(within(reopened).getByText('What is on?')).toBeInTheDocument();
    expect(within(reopened).getByText('Here is what is on.')).toBeInTheDocument();
  });

  it('shows the bookings from an answer with their status', async () => {
    signInAs();
    fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'You have one booking.', bookings: [booking, { ...booking, id: 'booking-2', status: 'CANCELLED' }] },
      },
    });
    renderApp('/events');

    const panel = await openWidget();
    await send(panel, 'What have I booked?');

    const list = await within(panel).findByRole('list', { name: 'Your bookings' });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByText('Rock Night')).toBeInTheDocument();
    expect(within(items[0]).getByText('Confirmed')).toBeInTheDocument();
    expect(within(items[0]).getByText(/2 tickets/)).toBeInTheDocument();
    expect(within(items[1]).getByText('Cancelled')).toBeInTheDocument();
  });

  it('cancels a booking only after Confirm cancellation is pressed', async () => {
    signInAs();
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'Press Confirm cancellation to cancel it.', cancellationProposal: { booking } },
      },
      'POST /api/bookings/booking-1/cancel': { body: { ...booking, status: 'CANCELLED' } },
    });
    renderApp('/events');

    const panel = await openWidget();
    await send(panel, 'Cancel my Rock Night booking');
    const proposal = await within(panel).findByRole('region', { name: 'Cancellation proposal' });
    expect(within(proposal).getByText('Rock Night')).toBeInTheDocument();
    expect(api.requests.filter((request) => request.path.endsWith('/cancel'))).toHaveLength(0);

    await userEvent.click(within(proposal).getByRole('button', { name: 'Confirm cancellation' }));

    expect(await within(panel).findByRole('status')).toHaveTextContent('Cancelled 2 tickets for Rock Night');
    expect(api.requests.filter((request) => request.path === '/api/bookings/booking-1/cancel')).toHaveLength(1);
  });

  it('keeps the cancellation proposal and shows the reason when the API refuses', async () => {
    signInAs();
    fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/assistant/messages': { status: 201, body: { message: 'Confirm it.', cancellationProposal: { booking } } },
      'POST /api/bookings/booking-1/cancel': { status: 409, body: { message: 'This booking is already cancelled' } },
    });
    renderApp('/events');

    const panel = await openWidget();
    await send(panel, 'Cancel it');
    const proposal = await within(panel).findByRole('region', { name: 'Cancellation proposal' });
    await userEvent.click(within(proposal).getByRole('button', { name: 'Confirm cancellation' }));

    expect(await within(proposal).findByRole('alert')).toHaveTextContent('This booking is already cancelled');
  });

  it('books from a proposal in the widget after Confirm booking', async () => {
    signInAs();
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/assistant/messages': {
        status: 201,
        body: { message: 'Review it.', bookingProposal: { event, tickets: 2, totalInCents: 300000 } },
      },
      'POST /api/assistant/bookings/confirm': { status: 201, body: { ...booking, id: 'booking-9' } },
    });
    renderApp('/events');

    const panel = await openWidget();
    await send(panel, 'Book two for Rock Night');
    const proposal = await within(panel).findByRole('region', { name: 'Booking proposal' });
    await userEvent.click(within(proposal).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(panel).findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night');
    expect(api.requests.filter((request) => request.path.endsWith('/confirm'))).toHaveLength(1);
  });
});
