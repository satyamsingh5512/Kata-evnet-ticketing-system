import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { BookingWithEvent } from '../api/types';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

function aBooking(overrides: Partial<BookingWithEvent> = {}): BookingWithEvent {
  return {
    id: 'b-1',
    eventId: 'event-1',
    tickets: 2,
    totalInCents: 300000,
    status: 'CONFIRMED',
    bookedAt: '2026-12-01T10:00:00.000Z',
    event: anEvent({ name: 'Rock Night' }),
    ...overrides,
  };
}

describe('My bookings', () => {
  beforeEach(() => signInAs());

  it('is linked from the header', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([]) }, 'GET /api/bookings/me': { body: [] } });
    renderApp('/');

    await userEvent.click(screen.getByRole('link', { name: 'My bookings' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
  });

  it('lists bookings with tickets, total and status', async () => {
    fakeApi({
      'GET /api/bookings/me': {
        body: [
          aBooking(),
          aBooking({ id: 'b-2', status: 'CANCELLED', tickets: 1, totalInCents: 80000, event: anEvent({ id: 'e-2', name: 'Jazz' }) }),
        ],
      },
    });
    renderApp('/bookings');

    const rock = await screen.findByRole('article', { name: 'Rock Night' });
    expect(within(rock).getByText('2 tickets')).toBeInTheDocument();
    expect(within(rock).getByText('₹3,000')).toBeInTheDocument();
    expect(within(rock).getByText('Confirmed')).toBeInTheDocument();
    const jazz = screen.getByRole('article', { name: 'Jazz' });
    expect(within(jazz).getByText('1 ticket')).toBeInTheDocument();
    expect(within(jazz).getByText('Cancelled')).toBeInTheDocument();
  });

  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    fakeApi({
      'GET /api/bookings/me': {
        body: [
          aBooking({ id: 'b-1', event: anEvent({ id: 'e-1', name: 'Upcoming' }) }),
          aBooking({ id: 'b-2', status: 'CANCELLED', event: anEvent({ id: 'e-2', name: 'Already cancelled' }) }),
          aBooking({
            id: 'b-3',
            event: anEvent({ id: 'e-3', name: 'Started', startsAt: new Date(Date.now() - 60_000).toISOString() }),
          }),
        ],
      },
    });
    renderApp('/bookings');

    const upcoming = await screen.findByRole('article', { name: 'Upcoming' });
    expect(within(upcoming).getByRole('button', { name: 'Cancel booking' })).toBeEnabled();
    expect(within(screen.getByRole('article', { name: 'Already cancelled' })).queryByRole('button')).toBeNull();
    expect(within(screen.getByRole('article', { name: 'Started' })).queryByRole('button')).toBeNull();
  });

  it('asks for confirmation, then cancels the booking', async () => {
    let status: 'CONFIRMED' | 'CANCELLED' = 'CONFIRMED';
    const api = fakeApi({
      'GET /api/bookings/me': () => ({ body: [aBooking({ status })] }),
      'POST /api/bookings/b-1/cancel': () => {
        status = 'CANCELLED';
        return { body: { ...aBooking({ status }), event: undefined } };
      },
    });
    renderApp('/bookings');

    const card = await screen.findByRole('article', { name: 'Rock Night' });
    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel it' }));

    expect(await within(card).findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the booking when the user changes their mind', async () => {
    const api = fakeApi({ 'GET /api/bookings/me': { body: [aBooking()] } });
    renderApp('/bookings');

    const card = await screen.findByRole('article', { name: 'Rock Night' });
    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(screen.getByRole('button', { name: 'Keep booking' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
  });

  it('shows the server message when cancelling fails', async () => {
    fakeApi({
      'GET /api/bookings/me': { body: [aBooking()] },
      'POST /api/bookings/b-1/cancel': { status: 409, body: { message: 'This booking is already cancelled' } },
    });
    renderApp('/bookings');

    const card = await screen.findByRole('article', { name: 'Rock Night' });
    await userEvent.click(within(card).getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This booking is already cancelled');
  });

  it('has an empty state that points to the events', async () => {
    fakeApi({ 'GET /api/bookings/me': { body: [] } });
    renderApp('/bookings');

    expect(await screen.findByText('You have no bookings yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('shows an error when bookings cannot be loaded', async () => {
    fakeApi({ 'GET /api/bookings/me': { status: 500, body: { message: 'Internal server error' } } });
    renderApp('/bookings');

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your bookings');
  });
});
