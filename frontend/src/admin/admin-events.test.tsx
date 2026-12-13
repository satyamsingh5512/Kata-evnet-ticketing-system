import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

const rockNight = anEvent({ id: 'event-1', code: 'ROCK-01', name: 'Rock Night', priceInCents: 150000, seatsAvailable: 40 });

async function rowFor(name: string) {
  return screen.findByRole('row', { name: new RegExp(name) });
}

describe('Admin controls', () => {
  it('are hidden from normal users', async () => {
    signInAs({ role: 'USER' });
    fakeApi({ 'GET /api/events/search': { body: aPage([rockNight]) } });
    renderApp('/admin/events');

    expect(await screen.findByRole('region', { name: 'Recommended events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Manage events' })).toBeNull();
  });
});

describe('Manage events', () => {
  beforeEach(() => signInAs({ role: 'ADMIN', name: 'Admin' }));

  it('is linked from the header for admins and lists events with their codes', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([rockNight]) } });
    renderApp('/');

    await userEvent.click(await screen.findByRole('link', { name: 'Manage events' }));

    const row = await rowFor('Rock Night');
    expect(within(row).getByText('ROCK-01')).toBeInTheDocument();
    expect(within(row).getByText('40')).toBeInTheDocument();
  });

  it('validates the new event form before sending', async () => {
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderApp('/admin/events');

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    const dialog = screen.getByRole('dialog', { name: 'New event' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(within(dialog).getByText('Use 3 to 20 letters, digits or dashes')).toBeInTheDocument();
    expect(within(dialog).getByText('Enter a name')).toBeInTheDocument();
    expect(within(dialog).getByText('Pick a date and time')).toBeInTheDocument();
    expect(api.requests.some((request) => request.method === 'POST')).toBe(false);
  });

  it('creates an event', async () => {
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/events': (request) => ({ status: 201, body: { id: 'new', ...(request.body as object) } }),
    });
    renderApp('/admin/events');

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    const dialog = screen.getByRole('dialog', { name: 'New event' });
    await userEvent.type(within(dialog).getByLabelText('Code'), 'jazz-7');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Jazz by the Bay');
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'NCPA, Mumbai');
    await userEvent.selectOptions(within(dialog).getByLabelText('Category'), 'CONCERT');
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2027-02-20T19:30');
    await userEvent.type(within(dialog).getByLabelText('Price (₹)'), '799.50');
    await userEvent.type(within(dialog).getByLabelText('Seats'), '120');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Created Jazz by the Bay');
    const sent = api.requests.find((request) => request.method === 'POST')!.body;
    expect(sent).toEqual({
      code: 'jazz-7',
      name: 'Jazz by the Bay',
      venue: 'NCPA, Mumbai',
      category: 'CONCERT',
      startsAt: new Date('2027-02-20T19:30').toISOString(),
      priceInCents: 79950,
      seatsAvailable: 120,
    });
  });

  it('shows the server error when the code is taken', async () => {
    fakeApi({
      'GET /api/events/search': { body: aPage([]) },
      'POST /api/events': { status: 409, body: { message: 'Event code JAZZ-7 is already in use' } },
    });
    renderApp('/admin/events');

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }));
    const dialog = screen.getByRole('dialog', { name: 'New event' });
    await userEvent.type(within(dialog).getByLabelText('Code'), 'jazz-7');
    await userEvent.type(within(dialog).getByLabelText('Name'), 'Jazz');
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'NCPA');
    await userEvent.type(within(dialog).getByLabelText('Date and time'), '2027-02-20T19:30');
    await userEvent.type(within(dialog).getByLabelText('Price (₹)'), '100');
    await userEvent.type(within(dialog).getByLabelText('Seats'), '10');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Event code JAZZ-7 is already in use');
  });

  it('edits an event without sending seats', async () => {
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([rockNight]) },
      'PUT /api/events/event-1': (request) => ({ body: { ...rockNight, ...(request.body as object) } }),
    });
    renderApp('/admin/events');

    await userEvent.click(within(await rowFor('Rock Night')).getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit Rock Night' });
    expect(within(dialog).getByLabelText('Code')).toHaveValue('ROCK-01');
    expect(within(dialog).getByLabelText('Price (₹)')).toHaveValue(1500);
    expect(within(dialog).queryByLabelText('Seats')).toBeNull();
    const name = within(dialog).getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Rock Night Live');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved Rock Night Live');
    const sent = api.requests.find((request) => request.method === 'PUT')!.body as Record<string, unknown>;
    expect(sent.name).toBe('Rock Night Live');
    expect(sent).not.toHaveProperty('seatsAvailable');
  });

  it('adds seats to an event', async () => {
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([rockNight]) },
      'POST /api/events/event-1/add-seats': { body: { ...rockNight, seatsAvailable: 90 } },
    });
    renderApp('/admin/events');

    await userEvent.click(within(await rowFor('Rock Night')).getByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog', { name: 'Add seats to Rock Night' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    expect(within(dialog).getByText('Add at least 1 seat')).toBeInTheDocument();

    await userEvent.type(within(dialog).getByLabelText('Seats to add'), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Rock Night now has 90 seats available');
    expect(api.requests.find((request) => request.method === 'POST')!.body).toEqual({ seats: 50 });
  });

  it('deletes an event after confirmation', async () => {
    const api = fakeApi({
      'GET /api/events/search': { body: aPage([rockNight]) },
      'DELETE /api/events/event-1': { status: 204 },
    });
    renderApp('/admin/events');

    await userEvent.click(within(await rowFor('Rock Night')).getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Rock Night?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night');
    expect(api.requests.some((request) => request.method === 'DELETE')).toBe(true);
  });

  it('explains when an event cannot be deleted', async () => {
    fakeApi({
      'GET /api/events/search': { body: aPage([rockNight]) },
      'DELETE /api/events/event-1': {
        status: 409,
        body: { message: 'This event has confirmed bookings and cannot be deleted' },
      },
    });
    renderApp('/admin/events');

    await userEvent.click(within(await rowFor('Rock Night')).getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event has confirmed bookings and cannot be deleted');
  });
});
