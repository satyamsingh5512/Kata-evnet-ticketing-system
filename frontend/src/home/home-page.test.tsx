import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

describe('Landing page', () => {
  it('welcomes signed-out visitors without asking the API for events', async () => {
    const api = fakeApi({});
    renderApp('/');

    expect(await screen.findByRole('heading', { name: "What's on in Bengaluru" })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    const liveEvents = screen.getByRole('region', { name: 'The Best of Live Events' });
    expect(within(liveEvents).getByRole('link', { name: /Music Shows/ })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Recommended events' })).toBeNull();
    expect(api.requests).toHaveLength(0);
  });

  it('shows signed-in users a row of real, bookable recommended events', async () => {
    signInAs();
    fakeApi({
      'GET /api/events/search': {
        body: aPage([anEvent({ name: 'Rock Night' }), anEvent({ id: 'event-2', name: 'DevConf', category: 'CONFERENCE' })]),
      },
    });
    renderApp('/');

    const recommended = await screen.findByRole('region', { name: 'Recommended events' });
    expect(await within(recommended).findByRole('article', { name: 'DevConf' })).toBeInTheDocument();
    expect(within(recommended).getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/events');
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

  it('opens the events list filtered to a category from a live events card', async () => {
    signInAs();
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    renderApp('/');

    const liveEvents = await screen.findByRole('region', { name: 'The Best of Live Events' });
    await userEvent.click(within(liveEvents).getByRole('link', { name: /Sports Screenings/ }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toHaveValue('SPORTS');
    const listRequest = api.requests.findLast((request) => !request.query.has('pageSize'));
    expect(listRequest?.query.get('category')).toBe('SPORTS');
  });

  it('opens the events list filtered by name from the header search', async () => {
    signInAs();
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    renderApp('/');

    await userEvent.type(await screen.findByRole('combobox', { name: 'Search for events' }), 'rock');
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
