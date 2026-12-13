import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

describe('Landing page', () => {
  it('welcomes signed-out visitors without asking the API for events', async () => {
    const api = fakeApi({});
    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Live events, booked in a minute' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register');
    const tiles = screen.getByRole('region', { name: 'Browse by category' });
    expect(within(tiles).getByRole('link', { name: 'Concerts' })).toBeInTheDocument();
    expect(api.requests).toHaveLength(0);
  });

  it('shows signed-in users the featured carousel and a row of recommended events', async () => {
    signInAs();
    fakeApi({
      'GET /api/events/search': {
        body: aPage([anEvent({ name: 'Rock Night' }), anEvent({ id: 'event-2', name: 'DevConf', category: 'CONFERENCE' })]),
      },
    });
    renderApp('/');

    expect(await screen.findByRole('region', { name: 'Featured events' })).toBeInTheDocument();
    const recommended = screen.getByRole('region', { name: 'Recommended events' });
    expect(await within(recommended).findByRole('article', { name: 'DevConf' })).toBeInTheDocument();
    expect(within(recommended).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('region', { name: 'Browse by category' })).toBeInTheDocument();
  });

  it('scrolls the recommended row with its arrow buttons', async () => {
    signInAs();
    fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    const scrollBy = vi.fn();
    Element.prototype.scrollBy = scrollBy;
    renderApp('/');

    const recommended = await screen.findByRole('region', { name: 'Recommended events' });
    await within(recommended).findByRole('article', { name: 'Rock Night' });
    await userEvent.click(within(recommended).getByRole('button', { name: 'Scroll recommended events right' }));
    await userEvent.click(within(recommended).getByRole('button', { name: 'Scroll recommended events left' }));

    expect(scrollBy).toHaveBeenCalledTimes(2);
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0);
    expect(scrollBy.mock.calls[1][0].left).toBeLessThan(0);
    expect(scrollBy.mock.calls[0][0].behavior).toBe('smooth');
  });

  it('opens the events list filtered to a category from its tile', async () => {
    signInAs();
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    renderApp('/');

    const tiles = await screen.findByRole('region', { name: 'Browse by category' });
    await userEvent.click(within(tiles).getByRole('link', { name: 'Sports' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toHaveValue('SPORTS');
    const listRequest = api.requests.findLast((request) => !request.query.has('pageSize'));
    expect(listRequest?.query.get('category')).toBe('SPORTS');
  });

  it('opens the events list filtered by name from the header search', async () => {
    signInAs();
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    renderApp('/');

    await userEvent.type(screen.getByLabelText('Search for events'), 'rock');
    await userEvent.click(screen.getByRole('button', { name: 'Search events' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByLabelText('Event name')).toHaveValue('rock');
    const listRequest = api.requests.findLast((request) => !request.query.has('pageSize'));
    expect(listRequest?.query.get('name')).toBe('rock');
  });

  it('still sends signed-out visitors from the events list to the login page', async () => {
    fakeApi({});
    renderApp('/events');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
});
