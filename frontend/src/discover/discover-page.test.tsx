import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';
import { loadCatalog } from './catalog';
import { HeroCarousel } from './HeroCarousel';

describe('Discovery landing page', () => {
  it('shows skeletons first, then every section for the default city', async () => {
    fakeApi({});
    renderApp('/');

    expect(screen.getByText('Loading recommendations')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: "What's on in Bengaluru" })).toBeInTheDocument();
    for (const title of [
      'Recommended Movies',
      'The Best of Live Events',
      'Laughter Therapy',
      'Premieres',
      'Outdoor Events',
      'Top Games & Sports',
      'Explore Fun Activities',
    ]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    }
  });

  it('prints rating, votes and genre on movie cards and price from on event cards', async () => {
    fakeApi({});
    renderApp('/');

    const movie = await screen.findByRole('article', { name: 'The Monsoon Ledger' });
    expect(within(movie).getByText('8.7/10')).toBeInTheDocument();
    expect(within(movie).getByText('42.1K Votes')).toBeInTheDocument();
    expect(within(movie).getByText('Drama/Thriller')).toBeInTheDocument();
    expect(within(movie).getByRole('img', { name: 'Poster for The Monsoon Ledger' })).toHaveAttribute('loading', 'lazy');

    const laughter = screen.getByRole('region', { name: 'Laughter Therapy' });
    const show = within(laughter).getByRole('article', { name: 'Overthinking, Live' });
    expect(within(show).getByText('₹499 onwards')).toBeInTheDocument();
    expect(within(show).getByText('Sat, 19 Dec')).toBeInTheDocument();
  });

  it('switches city from the navbar popup, filters the rows and remembers the choice', async () => {
    fakeApi({});
    const { unmount } = renderApp('/');

    expect(await screen.findByRole('article', { name: 'Silk Board Standstill' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Choose city, current city Bengaluru' }));
    const picker = screen.getByRole('dialog', { name: 'Choose your city' });
    await userEvent.click(within(picker).getByRole('button', { name: 'Mumbai' }));

    expect(screen.queryByRole('dialog', { name: 'Choose your city' })).toBeNull();
    expect(screen.getByRole('heading', { name: "What's on in Mumbai" })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Local Fast to Churchgate' })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Silk Board Standstill' })).toBeNull();

    unmount();
    renderApp('/');
    expect(await screen.findByRole('heading', { name: "What's on in Mumbai" })).toBeInTheDocument();
  });

  it('closes the city popup with Escape', async () => {
    fakeApi({});
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Choose city, current city Bengaluru' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Choose your city' })).toBeNull();
  });

  it('suggests titles while typing and searches the events list for the chosen one', async () => {
    signInAs();
    const api = fakeApi({ 'GET /api/events/search': { body: aPage([anEvent()]) } });
    renderApp('/');

    const search = await screen.findByRole('combobox', { name: 'Search for events' });
    await userEvent.type(search, 'ledger');
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([expect.stringContaining('The Monsoon Ledger')]);

    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    const listRequest = api.requests.findLast((request) => !request.query.has('pageSize'));
    expect(listRequest?.query.get('name')).toBe('The Monsoon Ledger');
  });

  it('scrolls a card row with its arrow buttons', async () => {
    fakeApi({});
    const scrollBy = vi.fn();
    Element.prototype.scrollBy = scrollBy;
    renderApp('/');

    const row = await screen.findByRole('region', { name: 'Recommended Movies' });
    await userEvent.click(within(row).getByRole('button', { name: 'Scroll Recommended Movies right' }));
    await userEvent.click(within(row).getByRole('button', { name: 'Scroll Recommended Movies left' }));

    expect(scrollBy.mock.calls[0][0]).toMatchObject({ behavior: 'smooth' });
    expect(scrollBy.mock.calls[0][0].left).toBeGreaterThan(0);
    expect(scrollBy.mock.calls[1][0].left).toBeLessThan(0);
  });

  it('opens the mobile menu from the hamburger and offers a bottom tab bar', async () => {
    fakeApi({});
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Open menu' }));
    const menu = screen.getByRole('navigation', { name: 'Mobile menu' });
    expect(within(menu).getByRole('link', { name: 'Movies' })).toHaveAttribute('href', '/movies');
    await userEvent.click(screen.getByRole('button', { name: 'Close menu' }));
    expect(screen.queryByRole('navigation', { name: 'Mobile menu' })).toBeNull();

    const tabs = screen.getByRole('navigation', { name: 'Quick links' });
    expect(within(tabs).getAllByRole('link').map((link) => link.getAttribute('aria-label'))).toEqual([
      'Home tab',
      'Movies tab',
      'Events tab',
      'Profile tab',
    ]);
  });

  it('shows a dark footer with city-aware links', async () => {
    fakeApi({});
    renderApp('/');

    const footer = await screen.findByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Movies in Bengaluru' })).toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: 'Privacy' })).toBeInTheDocument();
    expect(within(footer).getByText(/© 2026 Box Office/)).toBeInTheDocument();
  });

  it('lists every movie for the city on the movies page', async () => {
    fakeApi({});
    renderApp('/movies');

    expect(await screen.findByRole('heading', { name: 'Movies in Bengaluru' })).toBeInTheDocument();
    expect(screen.getAllByRole('article').length).toBeGreaterThanOrEqual(10);
  });
});

describe('Hero carousel', () => {
  afterEach(() => vi.useRealTimers());

  // Fake timers, so autoplay only moves when the test advances the clock and a slow run cannot race it.
  // fireEvent is synchronous, so it does not wait on the frozen clock the way userEvent would.
  it('moves with arrows and dots, plays on its own and can be paused', async () => {
    const { heroSlides } = await loadCatalog();
    vi.useFakeTimers();
    render(
      <MemoryRouter>
        <HeroCarousel slides={heroSlides} intervalMs={4_000} />
      </MemoryRouter>,
    );

    const carousel = screen.getByRole('region', { name: 'Promotions' });
    const press = (name: string) => fireEvent.click(within(carousel).getByRole('button', { name }));
    const currentDot = () => within(carousel).getByRole('button', { current: true });
    expect(currentDot()).toHaveAccessibleName('Go to slide 1');

    press('Next slide');
    expect(currentDot()).toHaveAccessibleName('Go to slide 2');
    press('Go to slide 5');
    expect(currentDot()).toHaveAccessibleName('Go to slide 5');
    press('Next slide');
    expect(currentDot()).toHaveAccessibleName('Go to slide 1');

    act(() => vi.advanceTimersByTime(4_000));
    expect(currentDot()).toHaveAccessibleName('Go to slide 2');

    // Rotation holds while the pointer is over the carousel.
    fireEvent.mouseEnter(carousel);
    act(() => vi.advanceTimersByTime(12_000));
    expect(currentDot()).toHaveAccessibleName('Go to slide 2');
    fireEvent.mouseLeave(carousel);

    press('Pause slideshow');
    act(() => vi.advanceTimersByTime(12_000));
    expect(currentDot()).toHaveAccessibleName('Go to slide 2');
    expect(within(carousel).getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
  });
});
