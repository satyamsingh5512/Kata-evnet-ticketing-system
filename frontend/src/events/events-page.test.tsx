import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

describe('Events page', () => {
  beforeEach(() => signInAs());

  it('lists upcoming events with their details', async () => {
    fakeApi({
      'GET /api/events/search': {
        body: aPage([
          anEvent({ name: 'Rock Night', venue: 'Phoenix Arena, Pune', priceInCents: 150000, seatsAvailable: 40 }),
          anEvent({ id: 'event-2', name: 'DevConf', category: 'CONFERENCE', seatsAvailable: 1 }),
        ]),
      },
    });
    renderApp('/');

    const rockNight = await screen.findByRole('article', { name: 'Rock Night' });
    expect(within(rockNight).getByText('Phoenix Arena, Pune')).toBeInTheDocument();
    expect(within(rockNight).getByText('Concert')).toBeInTheDocument();
    expect(within(rockNight).getByText('₹1,500')).toBeInTheDocument();
    expect(within(rockNight).getByText('40 seats left')).toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: 'DevConf' })).getByText('1 seat left')).toBeInTheDocument();
  });

  it('shows the event date and time', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([anEvent({ startsAt: '2027-03-14T14:00:00.000Z' })]) } });
    renderApp('/');

    const card = await screen.findByRole('article', { name: 'Rock Night' });
    const time = within(card).getByText((_, element) => element?.tagName === 'TIME');
    expect(time).toHaveAttribute('dateTime', '2027-03-14T14:00:00.000Z');
  });

  it('shows a loading message while events are fetched', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderApp('/');

    expect(screen.getByText('Loading events')).toBeInTheDocument();
    await screen.findByText('No upcoming events yet.');
  });

  it('shows an error with a retry button when events cannot be loaded', async () => {
    let attempts = 0;
    fakeApi({
      'GET /api/events/search': () => {
        attempts += 1;
        return attempts === 1 ? { status: 500, body: { message: 'Internal server error' } } : { body: aPage([anEvent()]) };
      },
    });
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load events');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('article', { name: 'Rock Night' })).toBeInTheDocument();
  });

  it('sends the chosen filters to the search API', async () => {
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderApp('/');
    await screen.findByText('No upcoming events yet.');

    await userEvent.type(screen.getByLabelText('Event name'), 'rock');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'CONCERT');
    await userEvent.type(screen.getByLabelText('Venue'), 'Pune');
    await userEvent.type(screen.getByLabelText('From'), '2027-01-01');
    await userEvent.type(screen.getByLabelText('To'), '2027-01-31');
    await userEvent.type(screen.getByLabelText('Min price (₹)'), '500');
    await userEvent.type(screen.getByLabelText('Max price (₹)'), '2000');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    await screen.findByText('No events match these filters.');
    const query = api.requests.at(-1)!.query;
    expect(query.get('name')).toBe('rock');
    expect(query.get('category')).toBe('CONCERT');
    expect(query.get('venue')).toBe('Pune');
    expect(query.get('minPriceInCents')).toBe('50000');
    expect(query.get('maxPriceInCents')).toBe('200000');
    expect(new Date(query.get('from')!).getDate()).toBe(1);
    expect(new Date(query.get('to')!).getDate()).toBe(31);
  });

  it('clears the filters', async () => {
    fakeApi({ 'GET /api/events/search': { body: aPage([]) } });
    renderApp('/');
    await userEvent.type(screen.getByLabelText('Event name'), 'rock');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByText('No events match these filters.');

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));

    await screen.findByText('No upcoming events yet.');
    expect(screen.getByLabelText('Event name')).toHaveValue('');
  });

  it('pages through results', async () => {
    const api = fakeApi({
      'GET /api/events/search': (request) => ({
        body: {
          items: [anEvent({ name: `Show on page ${request.query.get('page') ?? '1'}` })],
          total: 25,
          page: Number(request.query.get('page') ?? 1),
          pageSize: 20,
        },
      }),
    });
    renderApp('/');
    await screen.findByRole('article', { name: 'Show on page 1' });

    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByRole('article', { name: 'Show on page 2' })).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(api.requests.at(-1)!.query.get('page')).toBe('2');
  });

  it('keeps Next enabled when the server capped the total', async () => {
    fakeApi({
      'GET /api/events/search': (request) => ({
        body: {
          items: [anEvent({ name: `Show on page ${request.query.get('page') ?? '1'}` })],
          total: 1000,
          isTotalCapped: true,
          page: Number(request.query.get('page') ?? 1),
          pageSize: 500,
        },
      }),
    });
    renderApp('/');
    await screen.findByRole('article', { name: 'Show on page 1' });
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(await screen.findByText('Page 2 of 2+')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });
});
