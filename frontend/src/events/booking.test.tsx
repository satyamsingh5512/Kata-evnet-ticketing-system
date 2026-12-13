import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

const rockNight = anEvent({ id: 'event-1', name: 'Rock Night', priceInCents: 150000, seatsAvailable: 5 });

async function openBookingFor(eventName: string) {
  const card = await screen.findByRole('article', { name: eventName });
  await userEvent.click(within(card).getByRole('button', { name: 'Book' }));
  return screen.getByRole('dialog', { name: `Book ${eventName}` });
}

describe('Booking tickets', () => {
  beforeEach(() => signInAs());

  it('disables Book for a sold-out event and says why', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([anEvent({ name: 'Full House', seatsAvailable: 0 })]) } });
    renderApp('/events');

    const card = await screen.findByRole('article', { name: 'Full House' });
    expect(within(card).getByRole('button', { name: 'Book' })).toBeDisabled();
    expect(within(card).getByText('Sold out')).toBeInTheDocument();
  });

  it('disables Book for an event that has started and says why', async () => {
    const started = anEvent({ name: 'Late Show', startsAt: new Date(Date.now() - 60_000).toISOString() });
    fakeApi({ 'GET /api/events/search': { body: aPage([started]) } });
    renderApp('/events');

    const card = await screen.findByRole('article', { name: 'Late Show' });
    expect(within(card).getByRole('button', { name: 'Book' })).toBeDisabled();
    expect(within(card).getByText('Already started')).toBeInTheDocument();
  });

  it('lets the user pick a ticket count and shows the total', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([rockNight]) } });
    renderApp('/events');

    const dialog = await openBookingFor('Rock Night');
    const tickets = within(dialog).getByLabelText('Tickets');
    expect(tickets).toHaveValue(1);
    await userEvent.clear(tickets);
    await userEvent.type(tickets, '2');

    expect(within(dialog).getByText('₹3,000')).toBeInTheDocument();
  });

  it('does not allow more tickets than seats left', async () => {
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([rockNight]) } });
    renderApp('/events');

    const dialog = await openBookingFor('Rock Night');
    const tickets = within(dialog).getByLabelText('Tickets');
    await userEvent.clear(tickets);
    await userEvent.type(tickets, '6');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(within(dialog).getByText('Only 5 seats are left')).toBeInTheDocument();
    expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
  });

  it('books the tickets, confirms it and refreshes seats left', async () => {
    let seatsLeft = 5;
    const api = fakeApi({
      'GET /api/events/search': () => ({ body: aPage([{ ...rockNight, seatsAvailable: seatsLeft }]) }),
      'POST /api/events/event-1/book': (request) => {
        const { tickets } = request.body as { tickets: number };
        seatsLeft -= tickets;
        return {
          status: 201,
          body: { id: 'b-1', eventId: 'event-1', tickets, totalInCents: 300000, status: 'CONFIRMED', bookedAt: new Date().toISOString() },
        };
      },
    });
    renderApp('/events');

    const dialog = await openBookingFor('Rock Night');
    const tickets = within(dialog).getByLabelText('Tickets');
    await userEvent.clear(tickets);
    await userEvent.type(tickets, '2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Booked 2 tickets for Rock Night');
    expect(api.requests.find((request) => request.method === 'POST')?.body).toEqual({ tickets: 2 });
    const card = screen.getByRole('article', { name: 'Rock Night' });
    expect(await within(card).findByText('3 seats left')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the server message when the booking is rejected', async () => {
    fakeApi({
      'GET /api/events/search': { body: aPage([rockNight]) },
      'POST /api/events/event-1/book': { status: 409, body: { message: 'Only 1 seat is left for this event' } },
    });
    renderApp('/events');

    const dialog = await openBookingFor('Rock Night');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only 1 seat is left for this event');
  });

  it('closes the dialog with Escape', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([rockNight]) } });
    renderApp('/events');

    await openBookingFor('Rock Night');
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
