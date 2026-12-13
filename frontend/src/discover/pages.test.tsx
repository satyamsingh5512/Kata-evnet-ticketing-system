import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aPage, anEvent, fakeApi } from '../test/fake-api';
import { renderApp, signInAs } from '../test/render';

function fakeBackend() {
  return fakeApi({
    'GET /api/events/search': { body: aPage([anEvent()]) },
    'GET /api/bookings/me': { body: [] },
  });
}

async function pageHeading() {
  return screen.findByRole('heading', { level: 1 });
}

function internalLinks(): string[] {
  return [...document.querySelectorAll<HTMLAnchorElement>('a[href]')]
    .map((link) => link.getAttribute('href') ?? '')
    .filter((href) => href.startsWith('/'));
}

describe('No dead pages', () => {
  it('every internal link from the home page and the pages it leads to opens a real page', async () => {
    signInAs({ role: 'ADMIN', name: 'Admin' });
    const visited = new Set<string>();
    let frontier = ['/'];

    for (let depth = 0; depth < 2; depth++) {
      const next: string[] = [];
      for (const href of frontier) {
        const [pathAndQuery, anchor] = href.split('#');
        const key = pathAndQuery || '/';
        if (visited.has(href)) continue;
        visited.add(href);

        fakeBackend();
        renderApp(key);
        const heading = await pageHeading();
        expect(heading, `${href} should open a real page`).not.toHaveTextContent('Page not found');
        if (anchor) {
          await screen.findAllByRole('heading', { level: 2 });
          expect(document.getElementById(anchor), `${href} should scroll to an existing section`).not.toBeNull();
        }
        next.push(...internalLinks());
        cleanup();
      }
      frontier = [...new Set(next)];
    }

    expect(visited.size).toBeGreaterThan(40);
  }, 120_000);

  it('sends social icons to real external sites in a new tab', async () => {
    fakeApi({});
    renderApp('/');

    const footer = await screen.findByRole('contentinfo');
    for (const link of within(footer).getAllByRole('link', { name: /on (Instagram|YouTube|LinkedIn|X)$/ })) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\//);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
  });

  it('shows a real 404 page instead of silently redirecting', async () => {
    fakeApi({});
    renderApp('/this-page-does-not-exist');

    expect(await pageHeading()).toHaveTextContent('Page not found');
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  });

  it('shows the 404 page for a movie, experience or activity that does not exist', async () => {
    for (const path of ['/movies/nope', '/experiences/nope', '/activities/nope']) {
      fakeApi({});
      renderApp(path);
      expect(await pageHeading(), path).toHaveTextContent('Page not found');
      cleanup();
    }
  });
});

describe('Discovery detail pages', () => {
  it('opens a movie from its card with synopsis, running time and similar movies', async () => {
    fakeApi({});
    renderApp('/');

    const card = await screen.findByRole('article', { name: 'The Monsoon Ledger' });
    await userEvent.click(within(card).getByRole('link', { name: 'The Monsoon Ledger' }));

    expect(await pageHeading()).toHaveTextContent('The Monsoon Ledger');
    expect(screen.getByText(/finds a ledger that records debts/)).toBeInTheDocument();
    expect(screen.getByText('2h 28m')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'More like this' })).toBeInTheDocument();
  });

  it('opens a themed event and links its Book tickets button to the real events search', async () => {
    fakeApi({});
    renderApp('/');

    const row = await screen.findByRole('region', { name: 'Laughter Therapy' });
    await userEvent.click(within(row).getByRole('link', { name: 'Overthinking, Live' }));

    expect(await pageHeading()).toHaveTextContent('Overthinking, Live');
    expect(screen.getByText('₹499 onwards')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Book tickets' })).toHaveAttribute('href', '/events?name=Overthinking%2C%20Live');
  });

  it('opens an activity tile with places and prices', async () => {
    fakeApi({});
    renderApp('/');

    const grid = await screen.findByRole('region', { name: 'Explore Fun Activities' });
    await userEvent.click(within(grid).getByRole('link', { name: 'Water Parks' }));

    expect(await pageHeading()).toHaveTextContent('Water Parks');
    expect(screen.getByText('Splash Bay')).toBeInTheDocument();
    expect(screen.getByText('₹999 onwards')).toBeInTheDocument();
  });

  it('lists offers with their codes', async () => {
    fakeApi({});
    renderApp('/offers');

    expect(await pageHeading()).toHaveTextContent('Offers');
    expect(screen.getByText('WEEKEND150')).toBeInTheDocument();
  });

  it('lists premieres on the stream page', async () => {
    fakeApi({});
    renderApp('/stream');

    expect(await pageHeading()).toHaveTextContent('Box Office Stream');
    expect(screen.getByRole('article', { name: 'Glasshouse Protocol' })).toBeInTheDocument();
  });
});
